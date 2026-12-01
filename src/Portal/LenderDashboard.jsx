import { useEffect, useState } from "react";
import { ClipboardCheck, LayoutDashboard, PackagePlus, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";
import { formatWhen, usePlatform } from "./platformStore.jsx";
import api from "../auth/api.js";

const NAV = [
    {
        id: "overview",
        label: "Overview",
        title: "Your lending desk",
        detail: "Add resources, manage listings, approve or decline requests, and confirm returns.",
        icon: LayoutDashboard,
    },
    {
        id: "listings",
        label: "Listings",
        title: "Your listings",
        detail: "Add a resource and keep each listing visible or hidden.",
        icon: PackagePlus,
    },
    {
        id: "requests",
        label: "Requests",
        title: "Borrow requests",
        detail: "Approve or decline people who want to borrow your items.",
        icon: ClipboardCheck,
    },
    {
        id: "returns",
        label: "Returns",
        title: "Confirm returns",
        detail: "Check items that borrowers have handed back.",
        icon: RotateCcw,
    },
];

function LenderDashboard({ user, onLogout }) {
    const platform = usePlatform();
    const [section, setSection] = useState("overview");
    const [resourceCount, setResourceCount] = useState(null);
    const [resourceError, setResourceError] = useState("");
    const listings = platform.listings.filter((listing) => listing.ownerEmail === user.email);
    const listingIds = new Set(listings.map((listing) => listing.id));
    const requests = platform.requests.filter((request) => listingIds.has(request.listingId));
    const pending = requests.filter((request) => request.status === "pending");
    const activeLoans = requests.filter((request) => ["approved", "returning"].includes(request.status));
    const awaitingConfirm = requests.filter((request) => request.status === "returning");

    function listingTitle(listingId) {
        return platform.listings.find((listing) => listing.id === listingId)?.title || "Item";
    }

    useEffect(() => {
        let active = true;
        api.get("/api/resources/my-resources/")
            .then(({ data }) => {
                if (active) setResourceCount(data.count);
            })
            .catch((error) => {
                if (active) setResourceError(error.response?.data?.detail || "Unable to load your resources.");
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
                    <div className="stat-grid">
                        <button type="button" className="stat-card" onClick={() => setSection("listings")}>
                            <span>Listings</span>
                            <strong>{resourceCount ?? "…"}</strong>
                            <small>Manage your resources</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("requests")}>
                            <span>Waiting on you</span>
                            <strong>{pending.length}</strong>
                            <small>Approve or decline</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("returns")}>
                            <span>Out on loan</span>
                            <strong>{activeLoans.length}</strong>
                            <small>{awaitingConfirm.length} ready to confirm</small>
                        </button>
                    </div>
                    <section className="panel">
                        <div className="panel-heading">
                            <h2>Latest requests</h2>
                            <button type="button" className="text-button" onClick={() => setSection("requests")}>Review all</button>
                        </div>
                        {requests.length === 0 ? (
                            <EmptyState
                                title="No requests yet"
                                detail="When someone asks to borrow one of your items, it will show up here."
                            />
                        ) : (
                            <RequestTable
                                requests={requests.slice(0, 4)}
                                listingTitle={listingTitle}
                                onApprove={(id) => platform.decideRequest(id, "approved", user.name || "Lender")}
                                onDecline={(id) => platform.decideRequest(id, "rejected", user.name || "Lender")}
                            />
                        )}
                    </section>
                </>
            )}

            {section === "listings" && (
                <section className="panel lender-resource-entry">
                    <h2>Manage your resources</h2>
                    <p>Add listings, edit resource details and photos, or update availability.</p>
                    {resourceError && <p className="banner" role="alert">{resourceError}</p>}
                    <div className="row-actions">
                        <Link className="primary-action" to="/resources/new">Add a resource</Link>
                        <Link className="secondary-action" to="/my-resources">View my resources</Link>
                    </div>
                </section>
            )}

            {section === "requests" && (
                <section className="panel">
                    {requests.length === 0 ? (
                        <EmptyState title="No open requests" detail="New borrow requests land here for you to approve or decline." />
                    ) : (
                        <RequestTable
                            requests={requests}
                            listingTitle={listingTitle}
                            onApprove={(id) => platform.decideRequest(id, "approved", user.name || "Lender")}
                            onDecline={(id) => platform.decideRequest(id, "rejected", user.name || "Lender")}
                        />
                    )}
                </section>
            )}

            {section === "returns" && (
                <section className="panel">
                    {requests.filter((request) => ["returning", "returned", "approved"].includes(request.status)).length === 0 ? (
                        <EmptyState title="No returns to confirm" detail="After you approve a loan, the return will show up here." />
                    ) : (
                        <ul className="record-list">
                            {requests
                                .filter((request) => ["approved", "returning", "returned"].includes(request.status))
                                .map((request) => (
                                    <li key={request.id}>
                                        <div>
                                            <strong>{listingTitle(request.listingId)}</strong>
                                            <p>{request.borrowerName} · {formatWhen(request.requestedOn)}</p>
                                        </div>
                                        <div className="row-actions">
                                            <StatusPill status={request.status} />
                                            {request.status === "returning" && (
                                                <button
                                                    type="button"
                                                    className="primary-action"
                                                    onClick={() => platform.confirmReturn(request.id, user.name || "Lender")}
                                                >
                                                    Confirm return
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

function RequestTable({ requests, listingTitle, onApprove, onDecline }) {
    return (
        <ul className="record-list">
            {requests.map((request) => (
                <li key={request.id}>
                    <div>
                        <strong>{listingTitle(request.listingId)}</strong>
                        <p>{request.borrowerName} · {formatWhen(request.requestedOn)}</p>
                        {request.note && <p className="record-note">{request.note}</p>}
                    </div>
                    <div className="row-actions">
                        <StatusPill status={request.status} />
                        {request.status === "pending" && (
                            <>
                                <button type="button" className="primary-action" onClick={() => onApprove(request.id)}>Approve</button>
                                <button type="button" className="danger-action" onClick={() => onDecline(request.id)}>Decline</button>
                            </>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default LenderDashboard;
