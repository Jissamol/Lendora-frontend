import { useEffect, useState } from "react";
import { ClipboardCheck, ClipboardList, History, LayoutDashboard, PackagePlus, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { BorrowRequestsPanel } from "../Borrowing/Borrowing.jsx";
import api from "../auth/api.js";
import DashboardLayout from "./DashboardLayout.jsx";

const NAV = [
    {
        id: "overview",
        label: "Overview",
        title: "Your lending desk",
        detail: "Manage your listings and review incoming borrow requests.",
        icon: LayoutDashboard,
    },
    {
        id: "listings",
        label: "Listings",
        title: "Your listings",
        detail: "Add resources, update details and keep availability current.",
        icon: PackagePlus,
    },
    {
        id: "requests",
        label: "Incoming requests",
        title: "Incoming borrow requests",
        detail: "Review requested dates and decide whether to approve or reject.",
        icon: ClipboardCheck,
    },
    {
        id: "returns",
        label: "Active loans",
        title: "Active borrowings",
        detail: "Track approved loans and confirm returned resources.",
        icon: RotateCcw,
    },
    {
        id: "my-borrows",
        label: "My borrowing",
        title: "My borrow requests",
        detail: "Track resources you requested from other community members.",
        icon: ClipboardList,
    },
    {
        id: "borrow-history",
        label: "Borrowing history",
        title: "Borrowing history",
        detail: "Review completed, cancelled and declined requests you made.",
        icon: History,
    },
];

function LenderDashboard({ user, onLogout }) {
    const [section, setSection] = useState("overview");
    const [resourceCount, setResourceCount] = useState(null);
    const [resourceError, setResourceError] = useState("");

    useEffect(() => {
        let active = true;
        api.get("/api/resources/my-resources/")
            .then(({ data }) => {
                if (active) setResourceCount(data.count);
            })
            .catch((error) => {
                if (active) {
                    setResourceError(error.response?.data?.detail || "Unable to load your resources.");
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
                    <div className="stat-grid">
                        <button type="button" className="stat-card" onClick={() => setSection("listings")}>
                            <span>Listings</span>
                            <strong>{resourceCount ?? "…"}</strong>
                            <small>Manage your resources</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("requests")}>
                            <span>Borrow requests</span>
                            <strong>Review</strong>
                            <small>Respond to community members</small>
                        </button>
                        <button type="button" className="stat-card" onClick={() => setSection("returns")}>
                            <span>Active loans</span>
                            <strong>Track</strong>
                            <small>Manage returns</small>
                        </button>
                    </div>
                    <section className="panel">
                        <BorrowRequestsPanel mode="lender" group="open" title="Latest incoming requests" />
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
                    <BorrowRequestsPanel mode="lender" title="All incoming requests" />
                </section>
            )}

            {section === "returns" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="lender" group="loans" title="Current loans and returns" />
                </section>
            )}
            {section === "my-borrows" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="borrower" title="My requests" />
                </section>
            )}
            {section === "borrow-history" && (
                <section className="panel">
                    <BorrowRequestsPanel mode="borrower" group="history" title="My borrowing history" />
                </section>
            )}
        </DashboardLayout>
    );
}

export default LenderDashboard;
