import { useEffect, useState } from "react";
import { Activity, ArrowRight, CalendarDays, CircleCheck, Package, Users } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import api, { API_URL } from "../auth/api.js";
import { LoadingState } from "../UI/Feedback.jsx";
import "./CommunityDashboard.css";

function formatDate(value) {
    return value
        ? new Date(value).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
        : "Date unavailable";
}

function getErrorMessage(error) {
    const data = error.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    return error.message || "Community activity could not be loaded. Please try again.";
}

function ActivityChart({ items }) {
    const maximum = Math.max(
        1,
        ...items.flatMap((item) => [
            item.listings,
            item.completed_transactions,
            item.resources_available_again,
        ]),
    );
    const series = [
        { key: "listings", label: "Resources listed", className: "community-chart-listings" },
        { key: "completed_transactions", label: "Borrowings completed", className: "community-chart-completed" },
        { key: "resources_available_again", label: "Available again", className: "community-chart-available" },
    ];

    return (
        <div className="community-chart-scroll">
            <div className="community-chart" aria-hidden="true">
                {items.map((item) => (
                    <div className="community-chart-month" key={item.month} title={item.month}>
                        <div className="community-chart-bars">
                            {series.map((entry) => {
                                const value = Number(item[entry.key] || 0);
                                const height = value ? Math.max(4, (value / maximum) * 100) : 2;
                                return (
                                    <span
                                        className={`community-chart-bar ${entry.className}`}
                                        key={entry.key}
                                        style={{ height: `${height}%` }}
                                        title={`${entry.label}: ${value}`}
                                    />
                                );
                            })}
                        </div>
                        <span className="community-chart-label">{item.month.slice(5)}</span>
                    </div>
                ))}
            </div>
            <ul className="sr-only" aria-label="Monthly community activity breakdown">
                {items.map((item) => (
                    <li key={item.month}>
                        {item.month}: {item.listings || 0} listed, {item.completed_transactions || 0} completed borrowings, {item.resources_available_again || 0} available again
                    </li>
                ))}
            </ul>
            <div className="community-chart-legend" aria-hidden="true">
                {series.map((entry) => (
                    <span key={entry.key}>
                        <i className={entry.className} />
                        {entry.label}
                    </span>
                ))}
            </div>
        </div>
    );
}

function CommunityDashboard() {
    const { pathname } = useLocation();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        api.get("/api/community/activity/")
            .then(({ data: responseData }) => {
                if (active) {
                    setData(responseData);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            });
        return () => {
            active = false;
        };
    }, []);

    const stats = data?.stats;

    return (
        <div className="resource-page community-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="resource-topbar">
                <Link to="/" className="resource-brand" aria-label="Lendora home">
                    <span className="resource-brand-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <nav aria-label="Community navigation">
                    <Link to="/resources" aria-current={pathname === "/resources" ? "page" : undefined}>Browse resources</Link>
                    <Link to="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
                </nav>
            </header>

            <main className="resource-content" id="main-content" tabIndex={-1}>
                <div className="resource-page-heading community-heading">
                    <div>
                        <p className="resource-eyebrow">Together, we share</p>
                        <h1>Community activity</h1>
                        <p>
                            See how neighbors are sharing resources and making borrowing part of everyday community life.
                        </p>
                    </div>
                    <Link className="community-browse-link" to="/resources">
                        Explore resources <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                </div>

                {error && <p className="community-state community-error" role="alert">{error}</p>}
                {!data && !error && (
                    <LoadingState label="Loading community activity…" />
                )}
                {data && (
                    <>
                        <section className="community-stats" aria-label="Community statistics">
                            <article className="community-stat-card">
                                <span><Package size={18} aria-hidden="true" /> Resources shared</span>
                                <strong>{stats.total_resources.toLocaleString()}</strong>
                                <small>Listings in the community</small>
                            </article>
                            <article className="community-stat-card">
                                <span><CircleCheck size={18} aria-hidden="true" /> Completed borrowings</span>
                                <strong>{stats.completed_transactions.toLocaleString()}</strong>
                                <small>Successfully completed</small>
                            </article>
                            <article className="community-stat-card">
                                <span><Users size={18} aria-hidden="true" /> Active community members</span>
                                <strong>{stats.active_members.toLocaleString()}</strong>
                                <small>{stats.active_lenders.toLocaleString()} lenders · {stats.active_borrowers.toLocaleString()} borrowers</small>
                            </article>
                        </section>

                        <section className="community-panel community-impact">
                            <div className="community-impact-icon"><Activity size={21} aria-hidden="true" /></div>
                            <div>
                                <h2>Small shares, stronger communities</h2>
                                <p>
                                    Each completed borrowing is a real example of a neighbor getting more use from something already shared.
                                    These figures reflect recorded Lendora activity, not estimates of environmental savings.
                                </p>
                            </div>
                        </section>

                        <div className="community-content-grid">
                            <section className="community-panel community-chart-panel">
                                <div className="community-section-heading">
                                    <div>
                                        <p className="resource-eyebrow">Over the last 12 months</p>
                                        <h2>Community activity</h2>
                                    </div>
                                    <CalendarDays size={20} aria-hidden="true" />
                                </div>
                                <ActivityChart items={data.monthly_activity} />
                            </section>

                            <section className="community-panel">
                                <div className="community-section-heading">
                                    <div>
                                        <p className="resource-eyebrow">What neighbors share</p>
                                        <h2>Popular categories</h2>
                                    </div>
                                </div>
                                {data.popular_categories.length ? (
                                    <ol className="community-category-list">
                                        {data.popular_categories.map((category, index) => {
                                            const highest = data.popular_categories[0].resource_count;
                                            return (
                                                <li key={category.id}>
                                                    <div className="community-category-label">
                                                        <span><b>{index + 1}</b>{category.name}</span>
                                                        <strong>{category.resource_count}</strong>
                                                    </div>
                                                    <span className="community-category-track">
                                                        <span style={{ width: `${(category.resource_count / highest) * 100}%` }} />
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                ) : (
                                    <p className="community-empty">Category activity will appear as resources are shared.</p>
                                )}
                            </section>
                        </div>

                        <div className="community-content-grid community-lower-grid">
                            <section className="community-panel">
                                <div className="community-section-heading">
                                    <div>
                                        <p className="resource-eyebrow">Fresh from your neighbors</p>
                                        <h2>Recently added resources</h2>
                                    </div>
                                    <Link to="/resources">Browse all</Link>
                                </div>
                                {data.recent_resources.length ? (
                                    <div className="community-resource-list">
                                        {data.recent_resources.map((resource) => (
                                            <Link
                                                className="community-resource-item"
                                                to={`/resources/${resource.id}`}
                                                key={resource.id}
                                            >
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
                                                    <span className="community-resource-placeholder">
                                                        <Package size={20} aria-hidden="true" />
                                                    </span>
                                                )}
                                                <span className="community-resource-copy">
                                                    <strong>{resource.title}</strong>
                                                    <small>{resource.category} · {resource.condition}</small>
                                                    <small>{resource.availability} · Added {formatDate(resource.created_at)}</small>
                                                </span>
                                                <ArrowRight size={17} aria-hidden="true" />
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="community-empty">No available resources have been listed recently.</p>
                                )}
                            </section>

                            <section className="community-panel">
                                <div className="community-section-heading">
                                    <div>
                                        <p className="resource-eyebrow">Good things in motion</p>
                                        <h2>Community activity feed</h2>
                                    </div>
                                </div>
                                {data.activity_feed.length ? (
                                    <ol className="community-feed">
                                        {data.activity_feed.map((event, index) => {
                                            const descriptions = {
                                                resource_listed: "A new resource was listed",
                                                borrowing_completed: "A borrowing was completed",
                                                resource_available_again: "A resource became available again",
                                            };
                                            return (
                                                <li key={`${event.type}-${event.resource_id}-${event.occurred_at}-${index}`}>
                                                    <span className="community-feed-dot" aria-hidden="true" />
                                                    <div>
                                                        <strong>{descriptions[event.type]}</strong>
                                                        <p>{event.resource_title} · {event.category}</p>
                                                        <time dateTime={event.occurred_at}>{formatDate(event.occurred_at)}</time>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                ) : (
                                    <p className="community-empty">Community milestones will appear here as they happen.</p>
                                )}
                            </section>
                        </div>

                        <section className="community-panel community-completions">
                            <div className="community-section-heading">
                                <div>
                                    <p className="resource-eyebrow">Recently returned</p>
                                    <h2>Recent completed borrowings</h2>
                                </div>
                            </div>
                            {data.recent_completed_transactions.length ? (
                                <ul>
                                    {data.recent_completed_transactions.map((transaction, index) => (
                                        <li key={`${transaction.resource_title}-${transaction.completed_at}-${index}`}>
                                            <span>
                                                <strong>{transaction.resource_title}</strong>
                                                <small>{transaction.category}</small>
                                            </span>
                                            <time dateTime={transaction.completed_at}>{formatDate(transaction.completed_at)}</time>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="community-empty">Completed borrowings will appear here.</p>
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}

export default CommunityDashboard;
