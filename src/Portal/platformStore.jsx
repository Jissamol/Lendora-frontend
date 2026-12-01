import { createContext, useContext, useState } from "react";

const STORAGE_KEY = "lendora.platform.v1";

const initialPlatform = {
    categories: [
        { id: "tools", name: "Tools" },
        { id: "books", name: "Books" },
        { id: "kitchen", name: "Kitchen" },
        { id: "outdoor", name: "Outdoor" },
        { id: "electronics", name: "Electronics" },
    ],
    listings: [
        {
            id: "listing-drill",
            title: "Cordless drill",
            categoryId: "tools",
            description: "18V drill with two batteries and a mixed bit set.",
            location: "Fort Kochi",
            condition: "Good",
            ownerName: "Maya Chen",
            ownerEmail: "maya.chen@example.com",
            status: "active",
        },
        {
            id: "listing-tent",
            title: "4-person camping tent",
            categoryId: "outdoor",
            description: "Waterproof tent, groundsheet, and a small repair kit.",
            location: "Edappally",
            condition: "Good",
            ownerName: "Arun Das",
            ownerEmail: "arun.das@example.com",
            status: "active",
        },
        {
            id: "listing-mixer",
            title: "Stand mixer",
            categoryId: "kitchen",
            description: "Bowl, dough hook, and whisk. Best for weekend baking.",
            location: "Panampilly Nagar",
            condition: "Like new",
            ownerName: "Maya Chen",
            ownerEmail: "maya.chen@example.com",
            status: "active",
        },
        {
            id: "listing-textbook",
            title: "Calculus textbook",
            categoryId: "books",
            description: "Latest edition, light notes in pencil on a few pages.",
            location: "Kaloor",
            condition: "Fair",
            ownerName: "Priya Nair",
            ownerEmail: "priya.nair@example.com",
            status: "active",
        },
        {
            id: "listing-projector",
            title: "Portable projector",
            categoryId: "electronics",
            description: "HDMI cable included. Works best in a dim room.",
            location: "Edappally",
            condition: "Good",
            ownerName: "Arun Das",
            ownerEmail: "arun.das@example.com",
            status: "active",
        },
        {
            id: "listing-washer",
            title: "Pressure washer",
            categoryId: "tools",
            description: "For patios and bikes. Hose connector included.",
            location: "Kaloor",
            condition: "Good",
            ownerName: "Priya Nair",
            ownerEmail: "priya.nair@example.com",
            status: "active",
        },
    ],
    requests: [
        {
            id: "request-drill",
            listingId: "listing-drill",
            borrowerName: "Dev Kumar",
            borrowerEmail: "dev.kumar@example.com",
            note: "Need it Saturday morning for a shelf.",
            status: "pending",
            requestedOn: "2026-11-28T09:30:00.000Z",
        },
        {
            id: "request-tent",
            listingId: "listing-tent",
            borrowerName: "Sara Mathew",
            borrowerEmail: "sara.mathew@example.com",
            note: "Weekend trip with two friends.",
            status: "approved",
            requestedOn: "2026-11-22T14:10:00.000Z",
        },
        {
            id: "request-book",
            listingId: "listing-textbook",
            borrowerName: "Dev Kumar",
            borrowerEmail: "dev.kumar@example.com",
            note: "Exam next month.",
            status: "returning",
            requestedOn: "2026-11-12T11:00:00.000Z",
        },
    ],
    users: [
        { id: "user-maya", name: "Maya Chen", email: "maya.chen@example.com", role: "lender", status: "active", joined: "2026-08-02" },
        { id: "user-arun", name: "Arun Das", email: "arun.das@example.com", role: "lender", status: "active", joined: "2026-08-18" },
        { id: "user-priya", name: "Priya Nair", email: "priya.nair@example.com", role: "lender", status: "active", joined: "2026-09-04" },
        { id: "user-dev", name: "Dev Kumar", email: "dev.kumar@example.com", role: "borrower", status: "active", joined: "2026-09-21" },
        { id: "user-sara", name: "Sara Mathew", email: "sara.mathew@example.com", role: "borrower", status: "active", joined: "2026-10-11" },
    ],
    reports: [
        {
            id: "report-projector",
            subject: "Listing is missing the cable it promises",
            reporter: "Sara Mathew",
            target: "Portable projector",
            reason: "The HDMI cable was not in the case.",
            status: "open",
            filedOn: "2026-11-27T16:40:00.000Z",
        },
        {
            id: "report-spam",
            subject: "Repeated messages after a declined request",
            reporter: "Maya Chen",
            target: "Dev Kumar",
            reason: "Three follow-up messages after the request was declined.",
            status: "reviewed",
            filedOn: "2026-11-18T08:15:00.000Z",
        },
    ],
    disputes: [
        {
            id: "dispute-tent",
            subject: "Tent pole came back bent",
            parties: "Arun Das and Sara Mathew",
            summary: "The lender says a pole was bent. The borrower says it was already taped.",
            status: "open",
            openedOn: "2026-11-29T10:05:00.000Z",
        },
        {
            id: "dispute-book",
            subject: "Textbook returned two days late",
            parties: "Priya Nair and Dev Kumar",
            summary: "Both sides agreed the return window was missed. No further action.",
            status: "resolved",
            openedOn: "2026-11-20T13:20:00.000Z",
        },
    ],
    activity: [
        { id: "activity-1", text: "Sara Mathew requested the camping tent.", at: "2026-11-22T14:10:00.000Z" },
        { id: "activity-2", text: "Arun Das approved the camping tent request.", at: "2026-11-22T18:45:00.000Z" },
        { id: "activity-3", text: "Dev Kumar started the return for the calculus textbook.", at: "2026-11-29T09:00:00.000Z" },
        { id: "activity-4", text: "Sara Mathew filed a report about the portable projector.", at: "2026-11-27T16:40:00.000Z" },
    ],
};

const PlatformContext = createContext(null);

function loadPlatform() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return initialPlatform;
        const parsed = JSON.parse(saved);
        return {
            categories: parsed.categories?.length ? parsed.categories : initialPlatform.categories,
            listings: parsed.listings?.length ? parsed.listings : initialPlatform.listings,
            requests: Array.isArray(parsed.requests) ? parsed.requests : initialPlatform.requests,
            users: parsed.users?.length ? parsed.users : initialPlatform.users,
            reports: Array.isArray(parsed.reports) ? parsed.reports : initialPlatform.reports,
            disputes: Array.isArray(parsed.disputes) ? parsed.disputes : initialPlatform.disputes,
            activity: Array.isArray(parsed.activity) ? parsed.activity : initialPlatform.activity,
        };
    } catch {
        return initialPlatform;
    }
}

function createId() {
    return crypto.randomUUID();
}

export function categoryName(categories, categoryId) {
    return categories.find((category) => category.id === categoryId)?.name || "Other";
}

export function formatWhen(value) {
    return new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

export function PlatformProvider({ children }) {
    const [platform, setPlatform] = useState(loadPlatform);

    function update(recipe) {
        setPlatform((current) => {
            const result = recipe(current);
            const next = result.platform;
            const withActivity = result.activityText
                ? {
                    ...next,
                    activity: [
                        { id: createId(), text: result.activityText, at: new Date().toISOString() },
                        ...next.activity,
                    ].slice(0, 30),
                }
                : next;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(withActivity));
            return withActivity;
        });
    }

    function addListing(user, input) {
        const listing = {
            id: createId(),
            title: input.title.trim(),
            categoryId: input.categoryId,
            description: input.description.trim(),
            location: input.location.trim(),
            condition: input.condition,
            ownerName: user.name || user.email,
            ownerEmail: user.email,
            status: "active",
        };
        update((current) => ({
            platform: { ...current, listings: [listing, ...current.listings] },
            activityText: `${listing.ownerName} listed ${listing.title}.`,
        }));
    }

    function setListingStatus(listingId, status) {
        update((current) => {
            const listing = current.listings.find((item) => item.id === listingId);
            return {
                platform: {
                    ...current,
                    listings: current.listings.map((item) => (
                        item.id === listingId ? { ...item, status } : item
                    )),
                },
                activityText: `${listing?.title || "A listing"} is now ${status}.`,
            };
        });
    }

    function requestBorrow(user, listingId, note) {
        update((current) => {
            const listing = current.listings.find((item) => item.id === listingId);
            const alreadyOpen = current.requests.some((request) => (
                request.listingId === listingId
                && request.borrowerEmail === user.email
                && !["rejected", "returned"].includes(request.status)
            ));
            if (!listing || listing.status !== "active" || listing.ownerEmail === user.email || alreadyOpen) {
                return { platform: current };
            }
            const request = {
                id: createId(),
                listingId,
                borrowerName: user.name || user.email,
                borrowerEmail: user.email,
                note: note.trim(),
                status: "pending",
                requestedOn: new Date().toISOString(),
            };
            return {
                platform: { ...current, requests: [request, ...current.requests] },
                activityText: `${request.borrowerName} requested ${listing.title}.`,
            };
        });
    }

    function decideRequest(requestId, status, actorName) {
        update((current) => {
            const request = current.requests.find((item) => item.id === requestId);
            const listing = current.listings.find((item) => item.id === request?.listingId);
            const verb = status === "approved" ? "approved" : "declined";
            return {
                platform: {
                    ...current,
                    requests: current.requests.map((item) => (
                        item.id === requestId ? { ...item, status } : item
                    )),
                },
                activityText: `${actorName} ${verb} the request for ${listing?.title || "an item"}.`,
            };
        });
    }

    function markReturning(requestId, actorName) {
        update((current) => {
            const request = current.requests.find((item) => item.id === requestId);
            const listing = current.listings.find((item) => item.id === request?.listingId);
            return {
                platform: {
                    ...current,
                    requests: current.requests.map((item) => (
                        item.id === requestId ? { ...item, status: "returning" } : item
                    )),
                },
                activityText: `${actorName} started the return for ${listing?.title || "an item"}.`,
            };
        });
    }

    function confirmReturn(requestId, actorName) {
        update((current) => {
            const request = current.requests.find((item) => item.id === requestId);
            const listing = current.listings.find((item) => item.id === request?.listingId);
            return {
                platform: {
                    ...current,
                    requests: current.requests.map((item) => (
                        item.id === requestId ? { ...item, status: "returned" } : item
                    )),
                },
                activityText: `${actorName} confirmed the return of ${listing?.title || "an item"}.`,
            };
        });
    }

    function setUserStatus(email, status) {
        update((current) => ({
            platform: {
                ...current,
                users: current.users.map((person) => (
                    person.email === email ? { ...person, status } : person
                )),
            },
            activityText: `${email} is now ${status}.`,
        }));
    }

    function addCategory(name) {
        const trimmed = name.trim();
        update((current) => {
            if (!trimmed || current.categories.some((category) => category.name.toLowerCase() === trimmed.toLowerCase())) {
                return { platform: current };
            }
            return {
                platform: {
                    ...current,
                    categories: [...current.categories, { id: createId(), name: trimmed }],
                },
                activityText: `Category “${trimmed}” was added.`,
            };
        });
    }

    function setReportStatus(reportId, status) {
        update((current) => {
            const report = current.reports.find((item) => item.id === reportId);
            return {
                platform: {
                    ...current,
                    reports: current.reports.map((item) => (
                        item.id === reportId ? { ...item, status } : item
                    )),
                },
                activityText: `Report “${report?.subject || "Untitled"}” was marked ${status}.`,
            };
        });
    }

    function setDisputeStatus(disputeId, status) {
        update((current) => {
            const dispute = current.disputes.find((item) => item.id === disputeId);
            return {
                platform: {
                    ...current,
                    disputes: current.disputes.map((item) => (
                        item.id === disputeId ? { ...item, status } : item
                    )),
                },
                activityText: `Dispute “${dispute?.subject || "Untitled"}” was marked ${status}.`,
            };
        });
    }

    const value = {
        ...platform,
        addListing,
        setListingStatus,
        requestBorrow,
        decideRequest,
        markReturning,
        confirmReturn,
        setUserStatus,
        addCategory,
        setReportStatus,
        setDisputeStatus,
    };

    return (
        <PlatformContext.Provider value={value}>
            {children}
        </PlatformContext.Provider>
    );
}

export function usePlatform() {
    const value = useContext(PlatformContext);
    if (!value) {
        throw new Error("usePlatform must be used inside PlatformProvider");
    }
    return value;
}
