import { Link } from "react-router-dom";
import { Activity, Bell, Compass, Flag, LogOut, PackagePlus, Tags, UserRound } from "lucide-react";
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

    return (
        <div className="dashboard">
            <aside className="dashboard-sidebar">
                <Link to="/" className="logo">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <p className="dashboard-role">{ROLE_LABELS[user.role] || "Member"}</p>
                <nav className="dashboard-nav" aria-label="Dashboard">
                    {items.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                className={item.id === current.id ? "nav-item active" : "nav-item"}
                                onClick={() => onSection(item.id)}
                            >
                                <Icon size={18} aria-hidden="true" />
                                {item.label}
                            </button>
                        );
                    })}
                    <Link className="nav-item" to="/resources">
                        <Compass size={18} aria-hidden="true" />
                        Browse resources
                    </Link>
                    <Link className="nav-item" to="/community">
                        <Activity size={18} aria-hidden="true" />
                        Community activity
                    </Link>
                    <Link className="nav-item" to="/my-resources">
                        <PackagePlus size={18} aria-hidden="true" />
                        My resources
                    </Link>
                    <Link className="nav-item" to="/notifications">
                        <Bell size={18} aria-hidden="true" />
                        Notifications
                    </Link>
                    <Link className="nav-item" to="/my-reports">
                        <Flag size={18} aria-hidden="true" />
                        My reports
                    </Link>
                    <Link className="nav-item" to="/my-profile">
                        <UserRound size={18} aria-hidden="true" />
                        My profile
                    </Link>
                    {user.role === "admin" && (
                        <>
                            <Link className="nav-item" to="/admin/resources">
                                <PackagePlus size={18} aria-hidden="true" />
                                Manage resources
                            </Link>
                            <Link className="nav-item" to="/manage-categories">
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
                <div className="dashboard-body">{children}</div>
            </div>
        </div>
    );
}

export default DashboardLayout;
