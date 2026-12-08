import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, Bell, Compass, Flag, LogOut, Menu, PackagePlus, Tags, UserRound, X } from "lucide-react";
import { NotificationBell } from "../Notifications/Notifications.jsx";

const ROLE_LABELS = {
    lender: "Lender",
    borrower: "Borrower",
    admin: "Admin",
};

export function StatusPill({ status }) {
    const labels = {
        pending: "Pending",
        under_review: "Under review",
        approved: "Approved",
        rejected: "Rejected",
        cancelled: "Cancelled",
        active: "Active",
        return_requested: "Return requested",
        completed: "Completed",
        overdue: "Overdue",
        hidden: "Hidden",
        suspended: "Suspended",
        open: "Open",
        reviewed: "Reviewed",
        resolved: "Resolved",
        investigating: "Investigating",
    };

    return <span className={`status-pill status-${status}`}>{labels[status] || status}</span>;
}

export function EmptyState({ title, detail }) {
    return (
        <div className="empty-state">
            <strong>{title}</strong>
            <p>{detail}</p>
        </div>
    );
}

function DashboardLayout({ user, items, section, onSection, onLogout, children }) {
    const current = items.find((item) => item.id === section) || items[0];
    const { pathname } = useLocation();
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    useEffect(() => {
        if (!mobileNavOpen) return undefined;
        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setMobileNavOpen(false);
            }
        }
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [mobileNavOpen]);

    function handleSelectSection(id) {
        onSection(id);
        setMobileNavOpen(false);
    }

    return (
        <div className="dashboard">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <aside className="dashboard-sidebar">
                <div className="dashboard-sidebar-top">
                    <div>
                        <Link to="/" className="logo" aria-label="Lendora home">
                            <span className="logo-mark" aria-hidden="true">L</span>
                            Lendora
                        </Link>
                        <p className="dashboard-role">{ROLE_LABELS[user.role] || "Member"}</p>
                    </div>
                    <button
                        type="button"
                        className="dashboard-menu-toggle"
                        aria-expanded={mobileNavOpen}
                        aria-controls="dashboard-nav"
                        aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
                        onClick={() => setMobileNavOpen((open) => !open)}
                    >
                        {mobileNavOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
                        <span>{mobileNavOpen ? "Close" : "Menu"}</span>
                    </button>
                </div>
                <nav
                    id="dashboard-nav"
                    className={`dashboard-nav${mobileNavOpen ? " open" : ""}`}
                    aria-label="Dashboard"
                >
                    {items.map((item) => {
                        const Icon = item.icon;
                        const active = item.id === current.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                className={active ? "nav-item active" : "nav-item"}
                                aria-current={active ? "page" : undefined}
                                onClick={() => handleSelectSection(item.id)}
                            >
                                <Icon size={18} aria-hidden="true" />
                                {item.label}
                            </button>
                        );
                    })}
                    <Link className="nav-item" to="/resources" aria-current={pathname === "/resources" ? "page" : undefined}>
                        <Compass size={18} aria-hidden="true" />
                        Browse resources
                    </Link>
                    <Link className="nav-item" to="/community" aria-current={pathname === "/community" ? "page" : undefined}>
                        <Activity size={18} aria-hidden="true" />
                        Community activity
                    </Link>
                    <Link className="nav-item" to="/my-resources" aria-current={pathname === "/my-resources" ? "page" : undefined}>
                        <PackagePlus size={18} aria-hidden="true" />
                        My resources
                    </Link>
                    <Link className="nav-item" to="/notifications" aria-current={pathname === "/notifications" ? "page" : undefined}>
                        <Bell size={18} aria-hidden="true" />
                        Notifications
                    </Link>
                    <Link className="nav-item" to="/my-reports" aria-current={pathname === "/my-reports" ? "page" : undefined}>
                        <Flag size={18} aria-hidden="true" />
                        My reports
                    </Link>
                    <Link className="nav-item" to="/my-profile" aria-current={pathname === "/my-profile" ? "page" : undefined}>
                        <UserRound size={18} aria-hidden="true" />
                        My profile
                    </Link>
                    {user.role === "admin" && (
                        <>
                            <Link className="nav-item" to="/admin/resources" aria-current={pathname === "/admin/resources" ? "page" : undefined}>
                                <PackagePlus size={18} aria-hidden="true" />
                                Manage resources
                            </Link>
                            <Link className="nav-item" to="/manage-categories" aria-current={pathname === "/manage-categories" ? "page" : undefined}>
                                <Tags size={18} aria-hidden="true" />
                                Categories
                            </Link>
                        </>
                    )}
                </nav>
            </aside>

            <div className="dashboard-main">
                <header className="dashboard-topbar">
                    <div>
                        <p className="auth-eyebrow">{ROLE_LABELS[user.role]} dashboard</p>
                        <h1>{current.title}</h1>
                        <p className="dashboard-intro">{current.detail}</p>
                    </div>
                    <div className="dashboard-user">
                        <NotificationBell />
                        <div>
                            <strong>{user.name || user.email}</strong>
                            <span>{user.email}</span>
                        </div>
                        <button className="portal-logout" type="button" onClick={onLogout}>
                            <LogOut size={16} aria-hidden="true" />
                            Log out
                        </button>
                    </div>
                </header>
                <main className="dashboard-body" id="main-content" tabIndex={-1}>{children}</main>
            </div>
        </div>
    );
}

export default DashboardLayout;
