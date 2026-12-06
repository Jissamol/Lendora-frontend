import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../auth/api.js";
import { logout } from "../auth/auth.js";
import { LoadingState } from "../UI/Feedback.jsx";
import "./Portal.css";
import "./Dashboard.css";

const AdminDashboard = lazy(() => import("./AdminDashboard.jsx"));
const BorrowerDashboard = lazy(() => import("./BorrowerDashboard.jsx"));
const LenderDashboard = lazy(() => import("./LenderDashboard.jsx"));

const DESTINATIONS = {
    lender: "/lender-portal",
    borrower: "/borrower-portal",
    admin: "/admin-portal",
};

function Portal({ role }) {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        api.get("/api/auth/me/")
            .then(({ data }) => {
                if (active) setUser(data);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, []);

    if (!localStorage.getItem("accessToken") || localStorage.getItem("userRole") !== role) {
        return <Navigate to="/login" replace />;
    }

    if (failed) {
        return <Navigate to="/login" replace />;
    }

    if (!user) {
        return <main className="portal-page"><LoadingState label="Loading your dashboard…" /></main>;
    }

    if (user.role !== role) {
        return <Navigate to={DESTINATIONS[user.role] || "/login"} replace />;
    }

    async function handleLogout() {
        await logout();
        navigate("/login");
    }

    const Dashboard = {
        lender: LenderDashboard,
        borrower: BorrowerDashboard,
        admin: AdminDashboard,
    }[role];

    return (
        <Suspense fallback={<main className="portal-page"><LoadingState label="Loading your dashboard…" /></main>}>
            <Dashboard user={user} onLogout={handleLogout} />
        </Suspense>
    );
}

export default Portal;
