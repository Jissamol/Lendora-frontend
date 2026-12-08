import { useEffect, useState } from "react";
import {
    ArrowRight,
    ClipboardCheck,
    ClipboardList,
    Compass,
    History,
    PackagePlus,
    RotateCcw,
    Sparkles,
    Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { BorrowRequestsPanel } from "../Borrowing/Borrowing.jsx";
import api, { API_URL } from "../auth/api.js";
import DashboardLayout from "./DashboardLayout.jsx";

const NAV = [
    {
        id: "discover",
        label: "Discover",
        title: "Discover resources",
        detail: "Browse real listings shared by neighbors in your community.",
        icon: Compass,
    },
    {
        id: "requests",
        label: "My requests",
        title: "My borrow requests",
        detail: "Track requests, approvals, cancellations and decisions.",
        icon: ClipboardList,
    },
    {
        id: "returns",
        label: "Current loans",
        title: "Current borrowings",
        detail: "Track active loans and request a return when the item is ready.",
        icon: RotateCcw,
    },
    {
        id: "history",
        label: "History",
        title: "Borrowing history",
        detail: "Review completed, cancelled and declined requests.",
        icon: History,
    },
    {
        id: "incoming",
        label: "Incoming",
        title: "Incoming borrow requests",
        detail: "Manage requests for resources you have shared.",
        icon: ClipboardCheck,
    },
];

function BorrowerDashboard({ user, onLogout }) {
    const [section, setSection] = useState("discover");
    const [overview, setOverview] = useState({
        data: null,
        error: "",
        loading: true,
    });

    useEffect(() => {
        let current = true;
        api.get("/api/community/activity/")
            .then(({ data }) => {
                const stats = data?.stats;
                if (
                    !Number.isInteger(stats?.total_resources)
                    || !Number.isInteger(stats?.active_members)
                    || !Number.isInteger(stats?.completed_transactions)
                    || !Array.isArray(data?.recent_resources)
                ) {
                    throw new Error("Community insights are temporarily unavailable.");
                }
                if (current) setOverview({ data, error: "", loading: false });
            })
            .catch(() => {
                if (current) {
                    setOverview({
                        data: null,
                        error: "Community insights are temporarily unavailable.",
                        loading: false,
                    });
                }
            });
        return () => {
            current = false;
        };
    }, []);

    const stats = overview.data?.stats;
    const recentResources = overview.data?.recent_resources || [];
    const firstName = user.name?.trim().split(/\s+/)[0] || "neighbor";
    const statItems = [
        {
            label: "Resources shared",
            key: "total_resources",
            detail: "Community listings to explore",
            Icon: PackagePlus,
        },
        {
            label: "Active members",
            key: "active_members",
            detail: "Neighbors sharing and borrowing",
            Icon: Users,
        },
        {
            label: "Completed borrowings",
            key: "completed_transactions",
            detail: "Items successfully shared",
            Icon: ClipboardCheck,
        },
    ];

    function renderStat(key) {
        if (overview.loading) {
            return <span className="borrower-stat-skeleton" aria-hidden="true" />;
        }
        if (overview.error || !stats || !Number.isInteger(stats[key])) return "—";
        return new Intl.NumberFormat().format(stats[key]);
    }

    return (
        <DashboardLayout
            user={user}
            items={NAV}
            section={section}
            onSection={setSection}
            onLogout={onLogout}
        >
            {section === "discover" && (
                <div className="borrower-overview">
                    <section className="borrower-hero">
                        <div className="borrower-hero-copy">
                            <p className="borrower-hero-kicker">
                                <Sparkles size={15} aria-hidden="true" />
                                Shared locally, ready for your next project
                            </p>
                            <h2>Good things are closer than you think, {firstName}.</h2>
                            <p>
                                Find useful items from people nearby, make a request, and keep every
                                borrowing in one place.
                            </p>
                            <div className="borrower-hero-actions">
                                <Link className="borrower-hero-primary" to="/resources">
                                    Browse resources
                                    <ArrowRight size={17} aria-hidden="true" />
                                </Link>
                                <button
                                    className="borrower-hero-secondary"
                                    type="button"
                                    onClick={() => setSection("requests")}
                                >
                                    View my requests
                                </button>
                            </div>
                        </div>
                        <div className="borrower-hero-visual" aria-hidden="true">
                            <div className="borrower-hero-orbit">
                                <PackagePlus size={54} strokeWidth={1.5} />
                            </div>
                            <span className="borrower-hero-note">
                                <ClipboardCheck size={16} />
                                Shared by your community
                            </span>
                        </div>
                    </section>

                    {overview.error && (
                        <p className="borrower-overview-error" role="alert">{overview.error}</p>
                    )}

                    <section className="borrower-stat-grid" aria-label="Community overview">
                        {statItems.map(({ label, key, detail, Icon }) => (
                            <article className="borrower-stat-card" key={key}>
                                <div className="borrower-stat-heading">
                                    <span className="borrower-stat-icon">
                                        <Icon size={18} aria-hidden="true" />
                                    </span>
                                    <span>{label}</span>
                                </div>
                                <strong
                                    aria-label={overview.loading ? `Loading ${label.toLowerCase()}` : undefined}
                                    aria-busy={overview.loading}
                                >
                                    {renderStat(key)}
                                </strong>
                                <small>{detail}</small>
                            </article>
                        ))}
                    </section>

                    <div className="borrower-overview-grid">
                        <section className="borrower-overview-panel">
                            <div className="borrower-section-heading">
                                <div>
                                    <p className="borrower-section-kicker">Fresh from your neighbors</p>
                                    <h2>Recently shared</h2>
                                </div>
                                <Link to="/resources" className="borrower-view-all">
                                    Browse all
                                    <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>

                            {overview.loading ? (
                                <div className="borrower-resource-grid" role="status" aria-label="Loading recent resources">
                                    {Array.from({ length: 3 }, (_, index) => (
                                        <div className="borrower-resource-skeleton" key={index} aria-hidden="true">
                                            <span />
                                            <i />
                                            <i />
                                        </div>
                                    ))}
                                </div>
                            ) : recentResources.length ? (
                                <div className="borrower-resource-grid">
                                    {recentResources.slice(0, 3).map((resource) => (
                                        <Link
                                            className="borrower-resource-card"
                                            to={`/resources/${resource.id}`}
                                            key={resource.id}
                                        >
                                            <span className="borrower-resource-image">
                                                {resource.image_url ? (
                                                    <img
                                                        src={resource.image_url.startsWith("http")
                                                            ? resource.image_url
                                                            : `${API_URL}${resource.image_url}`}
                                                        alt=""
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                ) : (
                                                    <PackagePlus size={30} aria-hidden="true" />
                                                )}
                                                <span className="borrower-resource-status">{resource.availability}</span>
                                            </span>
                                            <span className="borrower-resource-copy">
                                                <small>{resource.category}</small>
                                                <strong>{resource.title}</strong>
                                                <span>{resource.condition} · Added {new Date(resource.created_at).toLocaleDateString()}</span>
                                                <span className="borrower-resource-link">
                                                    View details <ArrowRight size={15} aria-hidden="true" />
                                                </span>
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="borrower-empty-resources">
                                    <span className="borrower-empty-icon">
                                        <Compass size={22} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <strong>No recent listings yet</strong>
                                        <p>Browse all resources or check back as neighbors share more.</p>
                                    </div>
                                    <Link to="/resources" className="secondary-action">Explore resources</Link>
                                </div>
                            )}
                        </section>

                        <aside className="borrower-overview-panel borrower-quick-panel">
                            <div className="borrower-section-heading">
                                <div>
                                    <p className="borrower-section-kicker">Your activity</p>
                                    <h2>Quick links</h2>
                                </div>
                            </div>
                            <button
                                className="borrower-quick-link"
                                type="button"
                                onClick={() => setSection("requests")}
                            >
                                <span className="borrower-quick-icon"><ClipboardList size={18} aria-hidden="true" /></span>
                                <span><strong>My requests</strong><small>Follow decisions and updates</small></span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </button>
                            <button
                                className="borrower-quick-link"
                                type="button"
                                onClick={() => setSection("returns")}
                            >
                                <span className="borrower-quick-icon"><RotateCcw size={18} aria-hidden="true" /></span>
                                <span><strong>Current loans</strong><small>Manage active borrowings</small></span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </button>
                            <Link className="borrower-quick-link" to="/favorites">
                                <span className="borrower-quick-icon"><Compass size={18} aria-hidden="true" /></span>
                                <span><strong>Saved resources</strong><small>Return to your favourites</small></span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                            <Link className="borrower-community-link" to="/community">
                                <History size={16} aria-hidden="true" />
                                See community activity
                            </Link>
                        </aside>
                    </div>
                </div>
            )}
            {section === "requests" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="borrower" title="All requests" />
                </section>
            )}
            {section === "returns" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="borrower" group="loans" title="Current loans" />
                </section>
            )}
            {section === "history" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="borrower" group="history" title="Request history" />
                </section>
            )}
            {section === "incoming" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="lender" title="Incoming requests" />
                </section>
            )}
        </DashboardLayout>
    );
}

export default BorrowerDashboard;
