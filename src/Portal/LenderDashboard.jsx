import { useState } from "react";
import { ClipboardCheck, LayoutDashboard, PackagePlus, RotateCcw } from "lucide-react";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";
import { categoryName, formatWhen, usePlatform } from "./platformStore.jsx";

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

const EMPTY_FORM = {
    title: "",
    categoryId: "tools",
    condition: "Good",
    location: "",
    description: "",
};

function LenderDashboard({ user, onLogout }) {
    const platform = usePlatform();
    const [section, setSection] = useState("overview");
    const [form, setForm] = useState(EMPTY_FORM);
    const listings = platform.listings.filter((listing) => listing.ownerEmail === user.email);
    const listingIds = new Set(listings.map((listing) => listing.id));
    const requests = platform.requests.filter((request) => listingIds.has(request.listingId));
    const pending = requests.filter((request) => request.status === "pending");
    const activeLoans = requests.filter((request) => ["approved", "returning"].includes(request.status));
    const awaitingConfirm = requests.filter((request) => request.status === "returning");

    function listingTitle(listingId) {
        return platform.listings.find((listing) => listing.id === listingId)?.title || "Item";
    }

    function handleAddListing(event) {
        event.preventDefault();
        platform.addListing(user, form);
        setForm({ ...EMPTY_FORM, categoryId: platform.categories[0]?.id || "tools" });
        setSection("listings");
    }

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
                            <strong>{listings.length}</strong>
                            <small>{listings.filter((listing) => listing.status === "active").length} visible</small>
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
                <div className="split-layout">
                    <form className="panel listing-form" onSubmit={handleAddListing}>
                        <h2>Add a resource</h2>
                        <label htmlFor="listing-title">Title</label>
                        <input
                            id="listing-title"
                            required
                            value={form.title}
                            onChange={(event) => setForm({ ...form, title: event.target.value })}
                        />
                        <label htmlFor="listing-category">Category</label>
                        <select
                            id="listing-category"
                            value={form.categoryId}
                            onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                        >
                            {platform.categories.map((category) => (
                                <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                        </select>
                        <label htmlFor="listing-condition">Condition</label>
                        <select
                            id="listing-condition"
                            value={form.condition}
                            onChange={(event) => setForm({ ...form, condition: event.target.value })}
                        >
                            <option>Like new</option>
                            <option>Good</option>
                            <option>Fair</option>
                        </select>
                        <label htmlFor="listing-location">Pickup area</label>
                        <input
                            id="listing-location"
                            required
                            value={form.location}
                            onChange={(event) => setForm({ ...form, location: event.target.value })}
                        />
                        <label htmlFor="listing-description">Description</label>
                        <textarea
                            id="listing-description"
                            required
                            rows={4}
                            value={form.description}
                            onChange={(event) => setForm({ ...form, description: event.target.value })}
                        />
                        <button className="auth-submit" type="submit">Publish listing</button>
                    </form>
                    <section className="panel">
                        <h2>Manage listings</h2>
                        {listings.length === 0 ? (
                            <EmptyState title="Nothing listed yet" detail="Publish a resource and neighbors can request it." />
                        ) : (
                            <ul className="record-list">
                                {listings.map((listing) => (
                                    <li key={listing.id}>
                                        <div>
                                            <strong>{listing.title}</strong>
                                            <p>{categoryName(platform.categories, listing.categoryId)} · {listing.location} · {listing.condition}</p>
                                        </div>
                                        <div className="row-actions">
                                            <StatusPill status={listing.status} />
                                            <button
                                                type="button"
                                                className="secondary-action"
                                                onClick={() => platform.setListingStatus(
                                                    listing.id,
                                                    listing.status === "active" ? "hidden" : "active",
                                                )}
                                            >
                                                {listing.status === "active" ? "Hide" : "Show"}
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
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
