import { useState } from "react";
import { Compass, ClipboardCheck, ClipboardList, History, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { BorrowRequestsPanel } from "../Borrowing/Borrowing.jsx";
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
                        Search real listings, compare availability and send a borrowing request directly to a lender.
                    </p>
                    <Link className="primary-action" to="/resources">Browse available resources</Link>
                </section>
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
