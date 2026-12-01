import { useState } from "react";
import { Compass, RotateCcw, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";
import { formatWhen, usePlatform } from "./platformStore.jsx";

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
        title: "Track requests",
        detail: "Follow each request from the first ask through approval.",
        icon: ClipboardList,
    },
    {
        id: "returns",
        label: "Returns",
        title: "Return items",
        detail: "Hand items back and let the lender confirm the return.",
        icon: RotateCcw,
    },
];

function BorrowerDashboard({ user, onLogout }) {
    const platform = usePlatform();
    const [section, setSection] = useState("discover");
    const myRequests = platform.requests.filter((request) => request.borrowerEmail === user.email);

    function listingTitle(listingId) {
        return platform.listings.find((listing) => listing.id === listingId)?.title || "Item";
    }

    const pendingCount = myRequests.filter((request) => request.status === "pending").length;
    const toReturn = myRequests.filter((request) => ["approved", "returning"].includes(request.status)).length;

    return (
        <DashboardLayout
            user={user}
            items={NAV}
            section={section}
            onSection={setSection}
            onLogout={onLogout}
        >
            {section === "discover" && (
                <section className="panel">
                    <h2>Explore community resources</h2>
                    <p className="dashboard-intro">
                        Search real listings, filter by category and availability, and view item details.
                        Borrow requests will be enabled when that feature is available.
                    </p>
                    <Link className="primary-action" to="/resources">Browse available resources</Link>
                    <div className="stat-grid dashboard-resource-stats">
                        <button type="button" className="stat-card" onClick={() => setSection("requests")}>
                            <span>Open requests</span>
                            <strong>{pendingCount}</strong>
                            <small>Waiting on a lender</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("returns")}>
                            <span>To return</span>
                            <strong>{toReturn}</strong>
                            <small>Approved loans in your care</small>
                        </button>
                    </div>
                </section>
            )}

            {section === "requests" && (
                <section className="panel">
                    {myRequests.length === 0 ? (
                        <EmptyState
                            title="You have not requested anything yet"
                            detail="Discover a resource and send a request to the lender."
                        />
                    ) : (
                        <ul className="record-list">
                            {myRequests.map((request) => (
                                <li key={request.id}>
                                    <div>
                                        <strong>{listingTitle(request.listingId)}</strong>
                                        <p>Requested {formatWhen(request.requestedOn)}</p>
                                        {request.note && <p className="record-note">{request.note}</p>}
                                    </div>
                                    <StatusPill status={request.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {section === "returns" && (
                <section className="panel">
                    {myRequests.filter((request) => ["approved", "returning", "returned"].includes(request.status)).length === 0 ? (
                        <EmptyState
                            title="Nothing to return"
                            detail="Approved loans appear here so you can hand the item back."
                        />
                    ) : (
                        <ul className="record-list">
                            {myRequests
                                .filter((request) => ["approved", "returning", "returned"].includes(request.status))
                                .map((request) => (
                                    <li key={request.id}>
                                        <div>
                                            <strong>{listingTitle(request.listingId)}</strong>
                                            <p>Requested {formatWhen(request.requestedOn)}</p>
                                        </div>
                                        <div className="row-actions">
                                            <StatusPill status={request.status} />
                                            {request.status === "approved" && (
                                                <button
                                                    type="button"
                                                    className="primary-action"
                                                    onClick={() => platform.markReturning(request.id, user.name || "Borrower")}
                                                >
                                                    Mark returned
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                        </ul>
                    )}
                </section>
            )}
        </DashboardLayout>
    );
}

export default BorrowerDashboard;
