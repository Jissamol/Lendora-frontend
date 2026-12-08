import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    Activity,
    ArrowRight,
    Flag,
    LayoutDashboard,
    Package,
    Scale,
    Star,
    Tags,
    Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import { LoadingState } from "../UI/Feedback.jsx";
import { useConfirmDialog } from "../UI/useConfirmDialog.jsx";
import { useModalFocus } from "../UI/useModalFocus.js";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";

const AdminReviewReports = lazy(() => import("../Reviews/AdminReviewReports.jsx"));
const EvidenceGallery = lazy(() => import("../Reports/Reports.jsx").then((module) => ({ default: module.EvidenceGallery })));

const NAV = [
    { id: "overview", label: "Overview", title: "Platform overview", detail: "Live community statistics, platform trends, and recent admin actions.", icon: LayoutDashboard },
    { id: "users", label: "Users", title: "Manage users", detail: "Search member accounts, review activity, and manage account access.", icon: Users },
    { id: "listings", label: "Listings", title: "Manage listings", detail: "Review all resource listings and manage availability or removal.", icon: Package },
    { id: "borrowings", label: "Borrowings", title: "Borrowings & overdue", detail: "Monitor active, pending, completed, and overdue borrowing requests.", icon: Activity },
    { id: "categories", label: "Categories", title: "Manage categories", detail: "Review categories and the listings associated with each one.", icon: Tags },
    { id: "reports", label: "Listing reports", title: "Reported listings", detail: "Review member reports and record moderation decisions.", icon: Flag },
    { id: "community-reports", label: "Community reports", title: "Report management", detail: "Review reports about listings, accounts, and borrowing transactions.", icon: Flag },
    { id: "reviews", label: "Review reports", title: "Review moderation", detail: "Review member feedback, act on reports, and keep ratings fair.", icon: Star },
    { id: "disputes", label: "Disputes", title: "Borrowing disputes", detail: "Review condition and damage reports linked to borrowing transactions.", icon: Scale },
    { id: "activity", label: "Admin activity", title: "Admin activity", detail: "Review recorded administrative actions.", icon: Activity },
];

const EMPTY_PAGE = { count: 0, results: [] };
const USER_STATUSES = [
    { value: "", label: "All account states" },
    { value: "active", label: "Active" },
    { value: "suspended", label: "Suspended" },
];
const USER_ROLES = [
    { value: "", label: "All roles" },
    { value: "borrower", label: "Borrower" },
    { value: "lender", label: "Lender" },
    { value: "admin", label: "Admin" },
];
const REPORT_STATUSES = [
    { value: "", label: "All report states" },
    { value: "open", label: "Open" },
    { value: "reviewed", label: "Reviewed" },
    { value: "resolved", label: "Resolved" },
    { value: "dismissed", label: "Dismissed" },
];
const DISPUTE_STATUSES = [
    { value: "", label: "All dispute states" },
    { value: "open", label: "Open" },
    { value: "investigating", label: "Investigating" },
    { value: "resolved", label: "Resolved" },
    { value: "dismissed", label: "Dismissed" },
];
const COMMUNITY_REPORT_STATUSES = [
    { value: "", label: "All report states" },
    { value: "pending", label: "Pending" },
    { value: "under_review", label: "Under review" },
    { value: "resolved", label: "Resolved" },
    { value: "rejected", label: "Rejected" },
];
const BORROWING_STATUSES = [
    { value: "", label: "All borrowing states" },
    { value: "overdue", label: "Overdue" },
    { value: "active", label: "Active" },
    { value: "return_requested", label: "Return requested" },
    { value: "approved", label: "Approved" },
    { value: "pending", label: "Pending" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "rejected", label: "Rejected" },
];

function formatWhen(value) {
    return value
        ? new Date(value).toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
        })
        : "Never";
}

function formatDate(value) {
    return value ? new Date(value).toLocaleDateString() : "—";
}

function hideRecordIds(summary) {
    return (summary || "").replace(/\s+#\d+\b/g, "").trim();
}

function Pagination({ page, pageCount, onChange, label }) {
    if (pageCount <= 1) return null;
    return (
        <nav className="admin-pagination" aria-label={`${label} pages`}>
            <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>Next</button>
        </nav>
    );
}

function BarChart({ title, items, valueKey, nameKey = "month", emptyMessage = "No records for this period." }) {
    const maximum = Math.max(1, ...items.map((item) => Number(item[valueKey] || 0)));
    return (
        <section className="admin-chart panel" aria-label={title}>
            <h2>{title}</h2>
            {items.length === 0 ? (
                <EmptyState title="No analytics yet" detail={emptyMessage} />
            ) : (
                <>
                    <div className={`admin-chart-bars${items.length > 8 ? " monthly" : ""}`} aria-hidden="true">
                        {items.map((item, index) => {
                            const value = Number(item[valueKey] || 0);
                            const height = value ? Math.max(5, (value / maximum) * 100) : 2;
                            const label = item[nameKey];
                            return (
                                <div className="admin-chart-column" key={`${label}-${index}`} title={`${label}: ${value}`}>
                                    <span className="admin-chart-value">{value}</span>
                                    <span className="admin-chart-track">
                                        <span className="admin-chart-bar" style={{ height: `${height}%` }} />
                                    </span>
                                    <span className="admin-chart-label">{items.length > 8 ? label.slice(5) : label}</span>
                                </div>
                            );
                        })}
                    </div>
                    <ul className="sr-only" aria-label={`${title} data`}>
                        {items.map((item, index) => (
                            <li key={`${item[nameKey]}-${index}`}>
                                {item[nameKey]}: {Number(item[valueKey] || 0)}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

function AdminDashboard({ user, onLogout }) {
    const { confirm, dialog } = useConfirmDialog();
    const [section, setSection] = useState("overview");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [overview, setOverview] = useState(null);
    const [activity, setActivity] = useState(EMPTY_PAGE);
    const [users, setUsers] = useState(EMPTY_PAGE);
    const [userSearch, setUserSearch] = useState("");
    const [appliedUserSearch, setAppliedUserSearch] = useState("");
    const [userRole, setUserRole] = useState("");
    const [userStatus, setUserStatus] = useState("");
    const [userPage, setUserPage] = useState(1);
    const [reports, setReports] = useState(EMPTY_PAGE);
    const [reportStatus, setReportStatus] = useState("open");
    const [reportPage, setReportPage] = useState(1);
    const [communityReports, setCommunityReports] = useState(EMPTY_PAGE);
    const [communityReportStatus, setCommunityReportStatus] = useState("pending");
    const [communityReportPage, setCommunityReportPage] = useState(1);
    const [communityResponses, setCommunityResponses] = useState({});
    const [disputes, setDisputes] = useState(EMPTY_PAGE);
    const [disputeStatus, setDisputeStatus] = useState("open");
    const [disputePage, setDisputePage] = useState(1);
    const [borrowings, setBorrowings] = useState(EMPTY_PAGE);
    const [borrowingStatus, setBorrowingStatus] = useState("overdue");
    const [borrowingSearch, setBorrowingSearch] = useState("");
    const [appliedBorrowingSearch, setAppliedBorrowingSearch] = useState("");
    const [borrowingPage, setBorrowingPage] = useState(1);
    const [activityPage, setActivityPage] = useState(1);
    const [selectedUser, setSelectedUser] = useState(null);
    const [userDetailLoading, setUserDetailLoading] = useState(false);
    const userModalRef = useRef(null);
    const userModalCloseRef = useRef(null);
    const [resolutions, setResolutions] = useState({});
    const [disputeErrors, setDisputeErrors] = useState({});
    const [busyId, setBusyId] = useState(null);
    const [refresh, setRefresh] = useState(0);

    const closeUserModal = useCallback(() => {
        setSelectedUser(null);
        setUserDetailLoading(false);
    }, []);

    useModalFocus(Boolean(selectedUser || userDetailLoading), userModalRef, closeUserModal, userModalCloseRef);

    const loadSection = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            if (section === "overview") {
                const [overviewResponse, activityResponse] = await Promise.all([
                    api.get("/api/admin/dashboard/"),
                    api.get("/api/admin/activity/", { params: { page: 1 } }),
                ]);
                setOverview(overviewResponse.data);
                setActivity(activityResponse.data);
            } else if (section === "users") {
                const { data } = await api.get("/api/admin/users/", {
                    params: {
                        page: userPage,
                        search: appliedUserSearch || undefined,
                        role: userRole || undefined,
                        status: userStatus || undefined,
                    },
                });
                setUsers(data);
            } else if (section === "reports") {
                const { data } = await api.get("/api/admin/resource-reports/", {
                    params: { page: reportPage, status: reportStatus || undefined },
                });
                setReports(data);
            } else if (section === "community-reports") {
                const { data } = await api.get("/api/admin/reports/", {
                    params: {
                        page: communityReportPage,
                        status: communityReportStatus || undefined,
                    },
                });
                setCommunityReports(data);
            } else if (section === "disputes") {
                const { data } = await api.get("/api/admin/disputes/", {
                    params: { page: disputePage, status: disputeStatus || undefined },
                });
                setDisputes(data);
            } else if (section === "borrowings") {
                const { data } = await api.get("/api/admin/borrow-requests/", {
                    params: {
                        page: borrowingPage,
                        status: borrowingStatus || undefined,
                        search: appliedBorrowingSearch || undefined,
                    },
                });
                setBorrowings(data);
            } else if (section === "activity") {
                const { data } = await api.get("/api/admin/activity/", { params: { page: activityPage } });
                setActivity(data);
            }
        } catch (requestError) {
            setError(getErrorMessage(requestError, "The admin request failed. Please try again."));
        } finally {
            setLoading(false);
        }
    }, [
        section,
        appliedUserSearch,
        userRole,
        userStatus,
        userPage,
        reportStatus,
        reportPage,
        communityReportStatus,
        communityReportPage,
        disputeStatus,
        disputePage,
        borrowingStatus,
        appliedBorrowingSearch,
        borrowingPage,
        activityPage,
    ]);

    useEffect(() => {
        void Promise.resolve().then(loadSection);
    }, [loadSection, refresh]);

    function changeSection(nextSection) {
        setNotice("");
        setError("");
        setSection(nextSection);
    }

    async function viewUser(userId) {
        setSelectedUser(null);
        setUserDetailLoading(true);
        setError("");
        try {
            const { data } = await api.get(`/api/admin/users/${userId}/`);
            setSelectedUser(data);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setUserDetailLoading(false);
        }
    }

    async function updateUserStatus(person) {
        const suspend = person.is_active;
        const action = suspend ? "suspend" : "reactivate";
        const confirmation = suspend
            ? `Suspend ${person.name}'s account? They will no longer be able to sign in.`
            : `Reactivate ${person.name}'s account?`;
        if (!(await confirm({
            title: `${suspend ? "Suspend" : "Reactivate"} this account?`,
            message: confirmation,
            confirmLabel: suspend ? "Suspend account" : "Reactivate account",
            danger: suspend,
        }))) return;
        setBusyId(person.id);
        setError("");
        setNotice("");
        try {
            await api.post(`/api/admin/users/${person.id}/${action}/`, {});
            setNotice(`${person.name}'s account was ${suspend ? "suspended" : "reactivated"}.`);
            setRefresh((current) => current + 1);
            if (selectedUser?.id === person.id) {
                const { data } = await api.get(`/api/admin/users/${person.id}/`);
                setSelectedUser(data);
            }
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    async function updateReport(report, nextStatus) {
        setBusyId(report.id);
        setError("");
        try {
            await api.patch(`/api/admin/resource-reports/${report.id}/`, { status: nextStatus });
            setNotice(`Listing report marked ${nextStatus}.`);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    async function updateCommunityReport(report, nextStatus) {
        setBusyId(report.id);
        setError("");
        setNotice("");
        try {
            await api.patch(`/api/admin/reports/${report.id}/`, {
                status: nextStatus,
                admin_response: communityResponses[report.id] ?? report.admin_response ?? "",
            });
            setNotice(`Report marked ${nextStatus.replaceAll("_", " ")}.`);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    async function updateDispute(dispute, nextStatus) {
        const resolution = (resolutions[dispute.id] ?? dispute.resolution ?? "").trim();
        if (nextStatus === "resolved" && !resolution) {
            setDisputeErrors((current) => ({
                ...current,
                [dispute.id]: "Enter a resolution note before marking this dispute resolved.",
            }));
            document.getElementById(`dispute-resolution-${dispute.id}`)?.focus();
            return;
        }
        setDisputeErrors((current) => ({ ...current, [dispute.id]: "" }));
        setBusyId(dispute.id);
        setError("");
        try {
            await api.patch(`/api/admin/disputes/${dispute.id}/`, {
                status: nextStatus,
                resolution,
            });
            setNotice(`Dispute marked ${nextStatus}.`);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    const pageCount = (pageData) => Math.max(1, Math.ceil((pageData.count || 0) / 12));
    const stats = overview?.stats || {};
    const monthly = overview?.monthly || [];
    const openReports = stats.open_listing_reports || 0;
    const cards = [
        { label: "Registered users", value: stats.total_users, sub: `${stats.active_users || 0} active`, section: "users", icon: Users },
        { label: "Resources", value: stats.total_resources, sub: `${stats.available_resources || 0} available`, section: "listings", icon: Package },
        { label: "Active borrowings", value: stats.active_borrowings, sub: `${stats.pending_requests || 0} requests pending`, section: "borrowings", icon: Activity },
        { label: "Overdue resources", value: stats.overdue_resources, sub: "Currently overdue", section: "borrowings", icon: Scale },
        { label: "Completed transactions", value: stats.completed_transactions, sub: "All-time completed", section: "borrowings", icon: LayoutDashboard },
        { label: "Reported listings", value: stats.reported_listings, sub: `${openReports} open reports`, section: "reports", icon: Flag },
        { label: "Community reports", value: stats.community_reports, sub: `${stats.open_community_reports || 0} open reports`, section: "community-reports", icon: Flag },
        { label: "Open disputes", value: stats.open_disputes, sub: "Open or investigating", section: "disputes", icon: Scale },
    ];

    return (
        <DashboardLayout
            user={user}
            items={NAV}
            section={section}
            onSection={changeSection}
            onLogout={onLogout}
        >
            {error && <p className="admin-message error" role="alert">{error}</p>}
            {notice && <p className="admin-message success" role="status">{notice}</p>}
            {loading ? (
                <LoadingState label="Loading live community data…" />
            ) : (
                <>
                    {section === "overview" && (
                        <>
                            <div className="stat-grid admin-stat-grid">
                                {cards.map(({ label, value, sub, section: targetSection, icon: Icon }) => (
                                    <button
                                        type="button"
                                        className="stat-card"
                                        key={label}
                                        onClick={() => changeSection(targetSection)}
                                    >
                                        <span className="admin-stat-label"><Icon size={16} aria-hidden="true" />{label}</span>
                                        <strong>{value ?? 0}</strong>
                                        <small>{sub}</small>
                                    </button>
                                ))}
                            </div>
                            <div className="admin-analytics-grid">
                                <BarChart title="Monthly user registrations" items={monthly} valueKey="registrations" />
                                <BarChart title="Resource listing trends" items={monthly} valueKey="listings" />
                                <BarChart title="Borrowing activity" items={monthly} valueKey="borrowing" />
                                <BarChart title="Popular categories" items={overview?.popular_categories || []} valueKey="resource_count" nameKey="name" />
                                <BarChart title="Completed transactions" items={monthly} valueKey="completed" />
                                <BarChart title="Overdue resources by due month" items={monthly} valueKey="overdue" />
                            </div>
                            <ActivityList items={activity.results || []} title="Recent admin actions" />
                        </>
                    )}

                    {section === "users" && (
                        <>
                            <form
                                className="admin-filter-form panel"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    setUserPage(1);
                                    setAppliedUserSearch(userSearch.trim());
                                    setRefresh((current) => current + 1);
                                }}
                            >
                                <label>
                                    <span>Search users</span>
                                    <input
                                        type="search"
                                        value={userSearch}
                                        maxLength="100"
                                        onChange={(event) => setUserSearch(event.target.value)}
                                        placeholder="Name, email, or username"
                                    />
                                </label>
                                <label>
                                    <span>Role</span>
                                    <select value={userRole} onChange={(event) => { setUserRole(event.target.value); setUserPage(1); }}>
                                        {USER_ROLES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </label>
                                <label>
                                    <span>Account</span>
                                    <select value={userStatus} onChange={(event) => { setUserStatus(event.target.value); setUserPage(1); }}>
                                        {USER_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </label>
                                <button className="primary-action" type="submit">Search</button>
                            </form>
                            <section className="panel">
                                <div className="panel-heading">
                                    <h2>Registered members</h2>
                                    <span>{users.count} accounts</span>
                                </div>
                                {!users.results?.length ? (
                                    <EmptyState title="No users found" detail="Try changing the search text or filters." />
                                ) : (
                                    <ul className="record-list admin-user-list">
                                        {users.results.map((person) => (
                                            <li key={person.id}>
                                                <div>
                                                    <strong>{person.name}</strong>
                                                    <p>{person.email} · {person.role} · joined {formatDate(person.date_joined)}</p>
                                                    <p className="record-note">
                                                        {person.resource_count} resources · {person.borrow_request_count} borrower requests · {person.incoming_request_count} lender requests
                                                    </p>
                                                </div>
                                                <div className="row-actions">
                                                    <StatusPill status={person.is_active ? "active" : "suspended"} />
                                                    <button
                                                        className="secondary-action"
                                                        type="button"
                                                        aria-label={`View activity for ${person.name}`}
                                                        onClick={() => viewUser(person.id)}
                                                    >
                                                        Activity
                                                    </button>
                                                    {person.id !== user.id && (
                                                        <button
                                                            className={person.is_active ? "danger-action" : "primary-action"}
                                                            type="button"
                                                            disabled={busyId === person.id}
                                                            aria-label={`${person.is_active ? "Suspend" : "Reactivate"} ${person.name}`}
                                                            onClick={() => updateUserStatus(person)}
                                                        >
                                                            {person.is_active ? "Suspend" : "Reactivate"}
                                                        </button>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Pagination
                                    page={userPage}
                                    pageCount={pageCount(users)}
                                    onChange={setUserPage}
                                    label="User"
                                />
                            </section>
                        </>
                    )}

                    {section === "listings" && (
                        <section className="panel">
                            <h2>Resource moderation</h2>
                            <p className="dashboard-intro">The live resource manager supports search, category and availability filters, status updates, and listing removal. Changes to listings are recorded in the admin activity log.</p>
                            <div className="admin-action-links">
                                <Link className="primary-action" to="/admin/resources">Open all resource listings</Link>
                                <Link className="secondary-action" to="/resources">View public discovery</Link>
                            </div>
                        </section>
                    )}

                    {section === "borrowings" && (
                        <>
                            <form
                                className="admin-filter-form panel"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    setBorrowingPage(1);
                                    setAppliedBorrowingSearch(borrowingSearch.trim());
                                    setRefresh((current) => current + 1);
                                }}
                            >
                                <label>
                                    <span>Search borrowings</span>
                                    <input
                                        type="search"
                                        value={borrowingSearch}
                                        maxLength="100"
                                        onChange={(event) => setBorrowingSearch(event.target.value)}
                                        placeholder="Resource, borrower, or lender"
                                    />
                                </label>
                                <label>
                                    <span>Status</span>
                                    <select
                                        value={borrowingStatus}
                                        onChange={(event) => {
                                            setBorrowingStatus(event.target.value);
                                            setBorrowingPage(1);
                                        }}
                                    >
                                        {BORROWING_STATUSES.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </label>
                                <button className="primary-action" type="submit">Filter</button>
                            </form>
                            <section className="panel">
                                <div className="panel-heading">
                                    <h2>Borrowing requests</h2>
                                    <span>{borrowings.count} requests</span>
                                </div>
                                {!borrowings.results?.length ? (
                                    <EmptyState title="No borrowings found" detail="Borrowing requests matching this filter will appear here." />
                                ) : (
                                    <ul className="record-list">
                                        {borrowings.results.map((item) => (
                                            <li key={item.id}>
                                                <div className="admin-record-content">
                                                    <div className="review-card-heading">
                                                        <strong>{item.resource_title}</strong>
                                                        <StatusPill status={item.status} />
                                                    </div>
                                                    <p>{item.borrower_name} (borrower) · {item.lender_name} (lender)</p>
                                                    <p className="record-note">Period: {item.start_date} – {item.expected_return_date}</p>
                                                </div>
                                                <div className="row-actions">
                                                    <Link
                                                        className="secondary-action"
                                                        to={`/borrow-requests/${item.id}`}
                                                        aria-label={`View request for ${item.resource_title}`}
                                                    >
                                                        View request
                                                    </Link>
                                                    <Link
                                                        className="secondary-action"
                                                        to={`/resources/${item.resource_id}`}
                                                        aria-label={`View resource ${item.resource_title}`}
                                                    >
                                                        View resource
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Pagination
                                    page={borrowingPage}
                                    pageCount={pageCount(borrowings)}
                                    onChange={setBorrowingPage}
                                    label="Borrowing"
                                />
                            </section>
                        </>
                    )}

                    {section === "categories" && (
                        <section className="panel admin-category-card">
                            <span className="admin-category-icon" aria-hidden="true">
                                <Tags size={25} />
                            </span>
                            <div className="admin-category-copy">
                                <p className="admin-category-eyebrow">Resource catalog</p>
                                <h2>Keep listings easy to discover</h2>
                                <p>Organize community listings with clear, helpful categories.</p>
                                <div className="admin-category-tip">
                                    <strong>Good to know</strong>
                                    <span>Categories linked to existing resources can’t be deleted.</span>
                                </div>
                            </div>
                            <div className="admin-category-action">
                                <Link className="primary-action" to="/manage-categories">
                                    Open category manager
                                    <ArrowRight size={17} aria-hidden="true" />
                                </Link>
                                <small>Create, edit, and review categories</small>
                            </div>
                        </section>
                    )}

                    {section === "reports" && (
                        <>
                            <div className="admin-filter-form panel">
                                <label>
                                    <span>Report status</span>
                                    <select value={reportStatus} onChange={(event) => { setReportStatus(event.target.value); setReportPage(1); }}>
                                        {REPORT_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </label>
                            </div>
                            <section className="panel">
                                <div className="panel-heading">
                                    <h2>Reported resource listings</h2>
                                    <span>{reports.count} reports</span>
                                </div>
                                {!reports.results?.length ? (
                                    <EmptyState title="No listing reports" detail="Reports matching this status will appear here." />
                                ) : (
                                    <ul className="record-list">
                                        {reports.results.map((report) => (
                                            <li key={report.id}>
                                                <div className="admin-record-content">
                                                    <div className="review-card-heading">
                                                        <strong>{report.resource_title || report.resource?.title || "Removed listing"}</strong>
                                                        <StatusPill status={report.status} />
                                                    </div>
                                                    <p>{report.reporter_name} · {formatWhen(report.created_at)}</p>
                                                    <p className="record-note"><strong>{report.reason}</strong></p>
                                                    {report.details && <p className="record-note">{report.details}</p>}
                                                    {report.moderation_note && <p className="record-note">Admin note: {report.moderation_note}</p>}
                                                    {report.resource && (
                                                        <Link
                                                            to={`/resources/${report.resource.id}`}
                                                            aria-label={`View reported listing ${report.resource_title || report.resource.title}`}
                                                        >
                                                            View reported listing
                                                        </Link>
                                                    )}
                                                </div>
                                                <div className="row-actions">
                                                    {["open", "reviewed"].includes(report.status) && (
                                                        <>
                                                            {report.status === "open" && (
                                                                <button
                                                                    className="secondary-action"
                                                                    type="button"
                                                                    disabled={busyId === report.id}
                                                                    aria-label={`Mark listing report for ${report.resource_title || report.resource?.title || "listing"} as reviewed`}
                                                                    onClick={() => updateReport(report, "reviewed")}
                                                                >
                                                                    Mark reviewed
                                                                </button>
                                                            )}
                                                            <button
                                                                className="primary-action"
                                                                type="button"
                                                                disabled={busyId === report.id}
                                                                aria-label={`Resolve listing report for ${report.resource_title || report.resource?.title || "listing"}`}
                                                                onClick={() => updateReport(report, "resolved")}
                                                            >
                                                                Resolve report
                                                            </button>
                                                            <button
                                                                className="danger-action"
                                                                type="button"
                                                                disabled={busyId === report.id}
                                                                aria-label={`Dismiss listing report for ${report.resource_title || report.resource?.title || "listing"}`}
                                                                onClick={() => updateReport(report, "dismissed")}
                                                            >
                                                                Dismiss
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Pagination page={reportPage} pageCount={pageCount(reports)} onChange={setReportPage} label="Report" />
                            </section>
                        </>
                    )}

                    {section === "community-reports" && (
                        <>
                            <div className="admin-filter-form panel">
                                <label>
                                    <span>Report status</span>
                                    <select
                                        value={communityReportStatus}
                                        onChange={(event) => {
                                            setCommunityReportStatus(event.target.value);
                                            setCommunityReportPage(1);
                                        }}
                                    >
                                        {COMMUNITY_REPORT_STATUSES.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                            <section className="panel">
                                <div className="panel-heading">
                                    <h2>Community reports</h2>
                                    <span>{communityReports.count} reports</span>
                                </div>
                                {!communityReports.results?.length ? (
                                    <EmptyState title="No community reports" detail="Reports about listings, accounts, or transactions will appear here." />
                                ) : (
                                    <ul className="record-list">
                                        {communityReports.results.map((report) => (
                                            <li key={report.id}>
                                                <div className="admin-record-content">
                                                    <div className="review-card-heading">
                                                        <strong>{report.category.replaceAll("_", " ")}</strong>
                                                        <StatusPill status={report.status} />
                                                    </div>
                                                    <p>{report.reporter_name} · {formatWhen(report.created_at)}</p>
                                                    {report.resource && (
                                                        <p><Link to={`/resources/${report.resource.id}`}>Resource: {report.resource.title}</Link></p>
                                                    )}
                                                    {report.reported_user && <p>Reported member: {report.reported_user.name}</p>}
                                                    {report.borrow_request && (
                                                        <p>
                                                            <Link to={`/borrow-requests/${report.borrow_request.id}`}>
                                                                Borrowing: {report.borrow_request.resource_title}
                                                            </Link>
                                                        </p>
                                                    )}
                                                    <p className="record-note">{report.description}</p>
                                                    <Suspense fallback={<LoadingState label="Loading report evidence…" />}>
                                                        <EvidenceGallery evidence={report.evidence} />
                                                    </Suspense>
                                                    <label className="admin-resolution-field">
                                                        <span>Response to the submitter</span>
                                                        <textarea
                                                            rows="2"
                                                            maxLength="1000"
                                                            value={communityResponses[report.id] ?? report.admin_response ?? ""}
                                                            onChange={(event) => setCommunityResponses((current) => ({
                                                                ...current,
                                                                [report.id]: event.target.value,
                                                            }))}
                                                        />
                                                    </label>
                                                    {report.admin_response && (
                                                        <p className="record-note">Current response: {report.admin_response}</p>
                                                    )}
                                                </div>
                                                <div className="row-actions">
                                                    {!["resolved", "rejected"].includes(report.status) && (
                                                        <>
                                                            {report.status === "pending" && (
                                                                <button
                                                                    className="secondary-action"
                                                                    type="button"
                                                                    disabled={busyId === report.id}
                                                                    onClick={() => updateCommunityReport(report, "under_review")}
                                                                >
                                                                    Mark under review
                                                                </button>
                                                            )}
                                                            <button
                                                                className="primary-action"
                                                                type="button"
                                                                disabled={busyId === report.id}
                                                                onClick={() => updateCommunityReport(report, "resolved")}
                                                            >
                                                                Resolve
                                                            </button>
                                                            <button
                                                                className="danger-action"
                                                                type="button"
                                                                disabled={busyId === report.id}
                                                                onClick={() => updateCommunityReport(report, "rejected")}
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                    {["resolved", "rejected"].includes(report.status) && (
                                                        <button
                                                            className="secondary-action"
                                                            type="button"
                                                            disabled={busyId === report.id}
                                                            onClick={() => updateCommunityReport(report, report.status)}
                                                        >
                                                            Save response
                                                        </button>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Pagination
                                    page={communityReportPage}
                                    pageCount={pageCount(communityReports)}
                                    onChange={setCommunityReportPage}
                                    label="Community report"
                                />
                            </section>
                        </>
                    )}

                    {section === "reviews" && (
                        <Suspense fallback={<LoadingState label="Loading review reports…" />}>
                            <AdminReviewReports />
                        </Suspense>
                    )}

                    {section === "disputes" && (
                        <>
                            <div className="admin-filter-form panel">
                                <label>
                                    <span>Dispute status</span>
                                    <select value={disputeStatus} onChange={(event) => { setDisputeStatus(event.target.value); setDisputePage(1); }}>
                                        {DISPUTE_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </label>
                            </div>
                            <section className="panel">
                                <div className="panel-heading">
                                    <h2>Borrowing disputes and condition reports</h2>
                                    <span>{disputes.count} reports</span>
                                </div>
                                {!disputes.results?.length ? (
                                    <EmptyState title="No disputes" detail="Borrowers and lenders can submit condition or damage reports from a borrowing transaction." />
                                ) : (
                                    <ul className="record-list admin-dispute-list">
                                        {disputes.results.map((dispute) => (
                                            <li key={dispute.id}>
                                                <div className="admin-record-content">
                                                    <div className="review-card-heading">
                                                        <strong>{dispute.subject}</strong>
                                                        <StatusPill status={dispute.status} />
                                                    </div>
                                                    <p>
                                                        <Link to={`/borrow-requests/${dispute.borrow_request_id}`}>Borrowing: {dispute.resource_title}</Link>
                                                        {" · "}{formatWhen(dispute.created_at)}
                                                    </p>
                                                    <p>{dispute.borrower_name} (borrower) · {dispute.lender_name} (lender)</p>
                                                    <p className="record-note">{dispute.description}</p>
                                                    <p className="record-note">
                                                        Condition reported: {dispute.condition_before || "not provided"} → {dispute.condition_after || "not provided"}
                                                    </p>
                                                    {dispute.resolution && <p className="record-note">Resolution: {dispute.resolution}</p>}
                                                    {!["resolved", "dismissed"].includes(dispute.status) && (
                                                        <label className="admin-resolution-field" htmlFor={`dispute-resolution-${dispute.id}`}>
                                                            <span>Resolution note (required to resolve)</span>
                                                            <textarea
                                                                id={`dispute-resolution-${dispute.id}`}
                                                                rows="2"
                                                                maxLength="2000"
                                                                value={resolutions[dispute.id] ?? dispute.resolution ?? ""}
                                                                aria-invalid={Boolean(disputeErrors[dispute.id]) || undefined}
                                                                aria-describedby={disputeErrors[dispute.id] ? `dispute-resolution-error-${dispute.id}` : undefined}
                                                                onChange={(event) => {
                                                                    setResolutions((current) => ({ ...current, [dispute.id]: event.target.value }));
                                                                    if (disputeErrors[dispute.id]) {
                                                                        setDisputeErrors((current) => ({ ...current, [dispute.id]: "" }));
                                                                    }
                                                                }}
                                                            />
                                                            {disputeErrors[dispute.id] && (
                                                                <p id={`dispute-resolution-error-${dispute.id}`} className="field-error" role="alert">
                                                                    {disputeErrors[dispute.id]}
                                                                </p>
                                                            )}
                                                        </label>
                                                    )}
                                                </div>
                                                <div className="row-actions">
                                                    {!["resolved", "dismissed"].includes(dispute.status) && (
                                                        <>
                                                            {dispute.status === "open" && (
                                                                <button
                                                                    className="secondary-action"
                                                                    type="button"
                                                                    disabled={busyId === dispute.id}
                                                                    aria-label={`Investigate dispute ${dispute.subject}`}
                                                                    onClick={() => updateDispute(dispute, "investigating")}
                                                                >
                                                                    Investigate
                                                                </button>
                                                            )}
                                                            <button
                                                                className="primary-action"
                                                                type="button"
                                                                disabled={busyId === dispute.id}
                                                                aria-label={`Resolve dispute ${dispute.subject}`}
                                                                onClick={() => updateDispute(dispute, "resolved")}
                                                            >
                                                                Resolve
                                                            </button>
                                                            <button
                                                                className="danger-action"
                                                                type="button"
                                                                disabled={busyId === dispute.id}
                                                                aria-label={`Dismiss dispute ${dispute.subject}`}
                                                                onClick={() => updateDispute(dispute, "dismissed")}
                                                            >
                                                                Dismiss
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Pagination page={disputePage} pageCount={pageCount(disputes)} onChange={setDisputePage} label="Dispute" />
                            </section>
                        </>
                    )}

                    {section === "activity" && (
                        <>
                            <ActivityList items={activity.results || []} title="Recorded admin actions" />
                            <Pagination
                                page={activityPage}
                                pageCount={pageCount(activity)}
                                onChange={setActivityPage}
                                label="Activity"
                            />
                        </>
                    )}
                </>
            )}

            {dialog}
            {(selectedUser || userDetailLoading) && createPortal(
                <div
                    className="admin-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeUserModal();
                    }}
                >
                    <section
                        ref={userModalRef}
                        className="panel admin-user-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="admin-user-dialog-title"
                        tabIndex={-1}
                    >
                        <div className="panel-heading">
                            <h2 id="admin-user-dialog-title">User activity</h2>
                            <button
                                ref={userModalCloseRef}
                                className="text-button"
                                type="button"
                                aria-label="Close user activity dialog"
                                onClick={closeUserModal}
                            >
                                Close
                            </button>
                        </div>
                        {userDetailLoading ? (
                            <LoadingState label="Loading member activity…" />
                        ) : selectedUser && (
                            <>
                                <p><strong>{selectedUser.name}</strong> · {selectedUser.email}</p>
                                <p>{selectedUser.role} · {selectedUser.is_active ? "Active" : "Suspended"} · joined {formatDate(selectedUser.date_joined)} · last login {formatWhen(selectedUser.last_login)}</p>
                                <h3>Recent resource listings</h3>
                                {!selectedUser.recent_resources.length ? <p>No resource listings.</p> : (
                                    <ul className="admin-detail-list">
                                        {selectedUser.recent_resources.map((resource) => (
                                            <li key={resource.id}>
                                                <Link to={`/resources/${resource.id}`}>{resource.title}</Link>
                                                <span>{resource.category} · {resource.availability_status} · {formatWhen(resource.created_at)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <h3>Recent borrowing activity</h3>
                                {!selectedUser.recent_borrow_requests.length ? <p>No borrowing requests.</p> : (
                                    <ul className="admin-detail-list">
                                        {selectedUser.recent_borrow_requests.map((request) => (
                                            <li key={request.id}>
                                                <Link to={`/borrow-requests/${request.id}`}>{request.resource_title}</Link>
                                                <span>{request.participation} · {request.status} · {request.start_date}–{request.expected_return_date}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </>
                        )}
                    </section>
                </div>,
                document.body,
            )}
        </DashboardLayout>
    );
}

function ActivityList({ items, title }) {
    return (
        <section className="panel admin-activity">
            <h2>{title}</h2>
            {!items.length ? (
                <EmptyState title="No recorded admin activity" detail="Administrative account, listing, category, report, and dispute actions will be recorded here." />
            ) : (
                <ul className="activity-list">
                    {items.map((item) => (
                        <li key={item.id}>
                            <span><strong>{item.actor_name || "Community admin"}</strong> · {hideRecordIds(item.summary)}</span>
                            <time dateTime={item.created_at}>{formatWhen(item.created_at)}</time>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default AdminDashboard;
