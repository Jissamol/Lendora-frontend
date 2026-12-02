import { useEffect, useState } from "react";
import { Activity, Flag, LayoutDashboard, Package, Scale, Star, Tags, Users } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";
import { formatWhen, usePlatform } from "./platformStore.jsx";
import api from "../auth/api.js";
import AdminReviewReports from "../Reviews/AdminReviewReports.jsx";

const NAV = [
    {
        id: "overview",
        label: "Overview",
        title: "Platform overview",
        detail: "Watch users, listings, reports, disputes, and what is happening across Lendora.",
        icon: LayoutDashboard,
    },
    {
        id: "users",
        label: "Users",
        title: "Manage users",
        detail: "Review members and suspend accounts that need a pause.",
        icon: Users,
    },
    {
        id: "listings",
        label: "Listings",
        title: "Manage listings",
        detail: "Hide a listing or put it back in discovery.",
        icon: Package,
    },
    {
        id: "categories",
        label: "Categories",
        title: "Manage categories",
        detail: "Keep the groups borrowers use when they browse.",
        icon: Tags,
    },
    {
        id: "reports",
        label: "Reports",
        title: "Reports",
        detail: "Read member reports and mark them reviewed.",
        icon: Flag,
    },
    {
        id: "reviews",
        label: "Review reports",
        title: "Review moderation",
        detail: "Review member feedback, act on reports, and keep ratings fair.",
        icon: Star,
    },
    {
        id: "disputes",
        label: "Disputes",
        title: "Disputes",
        detail: "Follow disagreements between lenders and borrowers.",
        icon: Scale,
    },
    {
        id: "activity",
        label: "Activity",
        title: "Platform activity",
        detail: "A running log of listings, requests, returns, and moderation.",
        icon: Activity,
    },
];

function AdminDashboard({ user, onLogout }) {
    const platform = usePlatform();
    const [section, setSection] = useState("overview");
    const [resourceCount, setResourceCount] = useState(null);
    const [resourceError, setResourceError] = useState("");
    const openReports = platform.reports.filter((report) => report.status === "open").length;
    const openDisputes = platform.disputes.filter((dispute) => dispute.status === "open").length;

    useEffect(() => {
        let active = true;
        api.get("/api/resources/")
            .then(({ data }) => {
                if (active) setResourceCount(data.count);
            })
            .catch((error) => {
                if (active) {
                    setResourceCount(null);
                    setResourceError(error.response?.data?.detail || "Unable to load resource totals.");
                }
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <DashboardLayout
            user={user}
            items={NAV}
            section={section}
            onSection={setSection}
            onLogout={onLogout}
        >
            {section === "overview" && (
                <>
                    {resourceError && <p className="banner" role="alert">{resourceError}</p>}
                    <div className="stat-grid">
                        <button type="button" className="stat-card" onClick={() => setSection("users")}>
                            <span>Users</span>
                            <strong>{platform.users.length}</strong>
                            <small>{platform.users.filter((person) => person.status === "active").length} active</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("listings")}>
                            <span>Listings</span>
                            <strong>{resourceCount ?? "…"}</strong>
                            <small>Manage community resources</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("reports")}>
                            <span>Open reports</span>
                            <strong>{openReports}</strong>
                            <small>{platform.reports.length} filed</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("disputes")}>
                            <span>Open disputes</span>
                            <strong>{openDisputes}</strong>
                            <small>{platform.disputes.length} total</small>
                        </button>
                    </div>
                    <section className="panel">
                        <div className="panel-heading">
                            <h2>Recent activity</h2>
                            <button type="button" className="text-button" onClick={() => setSection("activity")}>View log</button>
                        </div>
                        <ActivityList items={platform.activity.slice(0, 5)} />
                    </section>
                </>
            )}

            {section === "users" && (
                <section className="panel">
                    <ul className="record-list">
                        {platform.users.map((person) => (
                            <li key={person.id}>
                                <div>
                                    <strong>{person.name}</strong>
                                    <p>{person.email} · {person.role} · joined {person.joined}</p>
                                </div>
                                <div className="row-actions">
                                    <StatusPill status={person.status} />
                                    {person.email !== user.email && (
                                        <button
                                            type="button"
                                            className={person.status === "active" ? "danger-action" : "primary-action"}
                                            onClick={() => platform.setUserStatus(
                                                person.email,
                                                person.status === "active" ? "suspended" : "active",
                                            )}
                                        >
                                            {person.status === "active" ? "Suspend" : "Restore"}
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {section === "listings" && (
                <section className="panel">
                    <h2>Community resources</h2>
                    <p className="dashboard-intro">Review, update availability, or remove listings from the live resource database.</p>
                    <Link className="primary-action" to="/admin/resources">Manage all resources</Link>
                </section>
            )}

            {section === "categories" && (
                <section className="panel">
                    <h2>Resource categories</h2>
                    <p className="dashboard-intro">Create, edit, or remove categories used by community resource listings.</p>
                    <Link className="primary-action" to="/manage-categories">Manage categories</Link>
                </section>
            )}

            {section === "reports" && (
                <section className="panel">
                    {platform.reports.length === 0 ? (
                        <EmptyState title="No reports" detail="Member reports will collect here." />
                    ) : (
                        <ul className="record-list">
                            {platform.reports.map((report) => (
                                <li key={report.id}>
                                    <div>
                                        <strong>{report.subject}</strong>
                                        <p>{report.reporter} reported {report.target} · {formatWhen(report.filedOn)}</p>
                                        <p className="record-note">{report.reason}</p>
                                    </div>
                                    <div className="row-actions">
                                        <StatusPill status={report.status} />
                                        {report.status === "open" && (
                                            <button
                                                type="button"
                                                className="primary-action"
                                                onClick={() => platform.setReportStatus(report.id, "reviewed")}
                                            >
                                                Mark reviewed
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {section === "reviews" && <AdminReviewReports />}

            {section === "disputes" && (
                <section className="panel">
                    {platform.disputes.length === 0 ? (
                        <EmptyState title="No disputes" detail="Open disagreements between members will show up here." />
                    ) : (
                        <ul className="record-list">
                            {platform.disputes.map((dispute) => (
                                <li key={dispute.id}>
                                    <div>
                                        <strong>{dispute.subject}</strong>
                                        <p>{dispute.parties} · {formatWhen(dispute.openedOn)}</p>
                                        <p className="record-note">{dispute.summary}</p>
                                    </div>
                                    <div className="row-actions">
                                        <StatusPill status={dispute.status} />
                                        {dispute.status === "open" && (
                                            <button
                                                type="button"
                                                className="primary-action"
                                                onClick={() => platform.setDisputeStatus(dispute.id, "resolved")}
                                            >
                                                Mark resolved
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {section === "activity" && (
                <section className="panel">
                    <ActivityList items={platform.activity} />
                </section>
            )}
        </DashboardLayout>
    );
}

function ActivityList({ items }) {
    if (items.length === 0) {
        return <EmptyState title="No activity yet" detail="Listings, requests, and moderation will be recorded here." />;
    }

    return (
        <ul className="activity-list">
            {items.map((item) => (
                <li key={item.id}>
                    <span>{item.text}</span>
                    <time dateTime={item.at}>{formatWhen(item.at)}</time>
                </li>
            ))}
        </ul>
    );
}

export default AdminDashboard;
