import { useMemo, useState } from "react";
import { Compass, RotateCcw, ClipboardList } from "lucide-react";
import DashboardLayout, { EmptyState, StatusPill } from "./DashboardLayout.jsx";
import { categoryName, formatWhen, usePlatform } from "./platformStore.jsx";

const NAV = [
    {
        id: "discover",
        label: "Discover",
        title: "Discover resources",
        detail: "Browse what neighbors are sharing and request the items you need.",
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
    const [query, setQuery] = useState("");
    const [categoryId, setCategoryId] = useState("all");
    const [notes, setNotes] = useState({});
    const myRequests = platform.requests.filter((request) => request.borrowerEmail === user.email);
    const suspended = platform.users.some((person) => person.email === user.email && person.status === "suspended");

    const visibleListings = useMemo(() => {
        const term = query.trim().toLowerCase();
        return platform.listings.filter((listing) => {
            if (listing.status !== "active") return false;
            if (categoryId !== "all" && listing.categoryId !== categoryId) return false;
            if (!term) return true;
            return [listing.title, listing.description, listing.location, listing.ownerName]
                .join(" ")
                .toLowerCase()
                .includes(term);
        });
    }, [platform.listings, query, categoryId]);

    function openRequest(listingId) {
        return myRequests.find((request) => (
            request.listingId === listingId && !["rejected", "returned"].includes(request.status)
        ));
    }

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
                <>
                    <div className="stat-grid">
                        <button type="button" className="stat-card" onClick={() => setSection("discover")}>
                            <span>Available</span>
                            <strong>{platform.listings.filter((listing) => listing.status === "active").length}</strong>
                            <small>Resources you can browse</small>
                        </button>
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
                    <div className="filters">
                        <input
                            type="search"
                            placeholder="Search title, place, or owner"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            aria-label="Search resources"
                        />
                        <div className="filter-chips" role="group" aria-label="Categories">
                            <button
                                type="button"
                                className={categoryId === "all" ? "chip active" : "chip"}
                                onClick={() => setCategoryId("all")}
                            >
                                All
                            </button>
                            {platform.categories.map((category) => (
                                <button
                                    key={category.id}
                                    type="button"
                                    className={categoryId === category.id ? "chip active" : "chip"}
                                    onClick={() => setCategoryId(category.id)}
                                >
                                    {category.name}
                                </button>
                            ))}
                        </div>
                    </div>
                    {suspended && (
                        <p className="banner" role="status">Your account is suspended, so new requests are paused.</p>
                    )}
                    {visibleListings.length === 0 ? (
                        <EmptyState title="No matching resources" detail="Try another category or a shorter search." />
                    ) : (
                        <div className="resource-grid">
                            {visibleListings.map((listing) => {
                                const current = openRequest(listing.id);
                                const ownListing = listing.ownerEmail === user.email;
                                return (
                                    <article key={listing.id} className="resource-card">
                                        <p className="resource-kicker">{categoryName(platform.categories, listing.categoryId)}</p>
                                        <h2>{listing.title}</h2>
                                        <p>{listing.description}</p>
                                        <p className="resource-meta">{listing.location} · {listing.condition} · {listing.ownerName}</p>
                                        {ownListing ? (
                                            <p className="record-note">This is one of your listings.</p>
                                        ) : current ? (
                                            <StatusPill status={current.status} />
                                        ) : (
                                            <form
                                                className="request-form"
                                                onSubmit={(event) => {
                                                    event.preventDefault();
                                                    platform.requestBorrow(user, listing.id, notes[listing.id] || "");
                                                    setNotes((currentNotes) => ({ ...currentNotes, [listing.id]: "" }));
                                                    setSection("requests");
                                                }}
                                            >
                                                <label className="sr-only" htmlFor={`note-${listing.id}`}>Note to the lender</label>
                                                <input
                                                    id={`note-${listing.id}`}
                                                    placeholder="Add a short note"
                                                    value={notes[listing.id] || ""}
                                                    onChange={(event) => setNotes({ ...notes, [listing.id]: event.target.value })}
                                                    disabled={suspended}
                                                />
                                                <button className="primary-action" type="submit" disabled={suspended}>
                                                    Request to borrow
                                                </button>
                                            </form>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </>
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
