import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../auth/api.js";
import { LoadingState } from "../UI/Feedback.jsx";
import { useConfirmDialog } from "../UI/useConfirmDialog.jsx";
import "./Notifications.css";

function getErrorMessage(error) {
    const data = error.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    return error.message || "Notifications could not be loaded.";
}

function formatTimestamp(value) {
    return new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getNotificationPath(notification) {
    return notification.link || (
        notification.related_type === "borrowrequest"
            ? `/borrow-requests/${notification.related_object_id}`
            : "/notifications"
    );
}

export function NotificationBell() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [error, setError] = useState("");
    const containerRef = useRef(null);
    const buttonRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        function handleKeyDown(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
                buttonRef.current?.focus();
            }
        }
        function handlePointerDown(event) {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handlePointerDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handlePointerDown);
        };
    }, [open]);

    const loadNotifications = useCallback(async () => {
        try {
            const { data } = await api.get("/api/notifications/");
            setNotifications(data.results || []);
            setUnreadCount(data.unread_count || 0);
            setError("");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }, []);

    useEffect(() => {
        void Promise.resolve().then(loadNotifications);
        const timer = window.setInterval(loadNotifications, 30000);
        window.addEventListener("focus", loadNotifications);
        window.addEventListener("lendora:notifications-updated", loadNotifications);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", loadNotifications);
            window.removeEventListener("lendora:notifications-updated", loadNotifications);
        };
    }, [loadNotifications]);

    async function openNotification(notification) {
        if (!notification.is_read) {
            try {
                await api.post(`/api/notifications/${notification.id}/read/`);
                setNotifications((current) => current.map((item) => (
                    item.id === notification.id ? { ...item, is_read: true } : item
                )));
                setUnreadCount((count) => Math.max(0, count - 1));
            } catch (requestError) {
                setError(getErrorMessage(requestError));
                return;
            }
        }
        setOpen(false);
        navigate(getNotificationPath(notification));
    }

    return (
        <div className="notification-bell" ref={containerRef}>
            <button
                ref={buttonRef}
                className="notification-bell-button"
                type="button"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={open}
                aria-controls={open ? "notification-popover" : undefined}
                onClick={() => setOpen((value) => !value)}
            >
                <Bell size={19} aria-hidden="true" />
                {unreadCount > 0 && (
                    <span className="notification-count">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>
            {open && (
                <section id="notification-popover" className="notification-popover" aria-label="Recent notifications">
                    <div className="notification-popover-heading">
                        <strong>Notifications</strong>
                        <span>{unreadCount} unread</span>
                    </div>
                    {error && <p className="notification-error" role="alert">{error}</p>}
                    {!notifications.length && !error ? (
                        <p className="notification-empty">You’re all caught up.</p>
                    ) : (
                        <ul>
                            {notifications.slice(0, 5).map((notification) => (
                                <li key={notification.id}>
                                    <button
                                        className={`notification-preview${notification.is_read ? "" : " unread"}`}
                                        type="button"
                                        onClick={() => openNotification(notification)}
                                    >
                                        <strong>{notification.title}</strong>
                                        <span>{notification.message}</span>
                                        <time dateTime={notification.created_at}>
                                            {formatTimestamp(notification.created_at)}
                                        </time>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Link className="notification-view-all" to="/notifications" onClick={() => setOpen(false)}>
                        View all notifications
                    </Link>
                </section>
            )}
        </div>
    );
}

export function NotificationsPage() {
    const navigate = useNavigate();
    const { confirm, dialog } = useConfirmDialog();
    const [notifications, setNotifications] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadNotifications = useCallback(async () => {
        try {
            const { data } = await api.get("/api/notifications/", { params: { page } });
            setError("");
            setNotifications(data.results || []);
            setPages(Math.max(1, Math.ceil((data.count || 0) / 12)));
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        void Promise.resolve().then(loadNotifications);
    }, [loadNotifications]);

    async function markAllRead() {
        setBusy(true);
        setError("");
        try {
            await api.post("/api/notifications/read-all/");
            setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
            setNotice("All notifications marked as read.");
            window.dispatchEvent(new Event("lendora:notifications-updated"));
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    async function markRead(notification) {
        if (notification.is_read) return true;
        try {
            await api.post(`/api/notifications/${notification.id}/read/`);
            setNotifications((current) => current.map((item) => (
                item.id === notification.id ? { ...item, is_read: true } : item
            )));
            window.dispatchEvent(new Event("lendora:notifications-updated"));
            return true;
        } catch (requestError) {
            setError(getErrorMessage(requestError));
            return false;
        }
    }

    async function deleteNotification(notificationId) {
        const accepted = await confirm({
            title: "Delete this notification?",
            message: "This notification will be permanently removed from your activity.",
            confirmLabel: "Delete notification",
            danger: true,
        });
        if (!accepted) return;
        setBusy(true);
        setError("");
        try {
            await api.delete(`/api/notifications/${notificationId}/`);
            setNotifications((current) => current.filter((item) => item.id !== notificationId));
            setNotice("Notification deleted.");
            window.dispatchEvent(new Event("lendora:notifications-updated"));
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="notifications-page" id="main-content" tabIndex={-1}>
            <header className="notifications-page-header">
                <div>
                    <p className="resource-eyebrow">Your activity</p>
                    <h1>Notifications</h1>
                    <p>Updates about your requests, resources and borrowing activity.</p>
                </div>
                <div className="notification-page-actions">
                    <Link className="secondary-action" to="/resources">Browse resources</Link>
                    <button className="primary-action" type="button" disabled={busy} onClick={markAllRead}>
                        <CheckCheck size={16} aria-hidden="true" />
                        Mark all as read
                    </button>
                </div>
            </header>
            {error && <p className="notification-error" role="alert">{error}</p>}
            {notice && <p className="notification-notice" role="status">{notice}</p>}
            <section className="notification-page-list" aria-live="polite">
                {loading ? (
                    <LoadingState label="Loading notifications…" />
                ) : !notifications.length ? (
                    <p className="notification-empty">You don’t have any notifications yet.</p>
                ) : (
                    <ul>
                        {notifications.map((notification) => (
                            <li className={notification.is_read ? "" : "unread"} key={notification.id}>
                                <div className="notification-item-content">
                                    <Link
                                        className="notification-item-title"
                                        to={getNotificationPath(notification)}
                                        onClick={async (event) => {
                                            event.preventDefault();
                                            if (await markRead(notification)) {
                                                navigate(getNotificationPath(notification));
                                            }
                                        }}
                                    >
                                        {notification.title}
                                    </Link>
                                    <p>{notification.message}</p>
                                    <time dateTime={notification.created_at}>
                                        {formatTimestamp(notification.created_at)}
                                    </time>
                                </div>
                                <button
                                    className="notification-delete"
                                    type="button"
                                    disabled={busy}
                                    aria-label={`Delete ${notification.title}`}
                                    onClick={() => deleteNotification(notification.id)}
                                >
                                    <Trash2 size={17} aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            {pages > 1 && (
                <nav className="notification-pagination" aria-label="Notification pages">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                        Previous
                    </button>
                    <span>Page {page} of {pages}</span>
                    <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>
                        Next
                    </button>
                </nav>
            )}
            {dialog}
        </main>
    );
}
