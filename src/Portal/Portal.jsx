import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../auth/api.js";
import { logout } from "../auth/auth.js";
import { LoadingState } from "../UI/Feedback.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import BorrowerDashboard from "./BorrowerDashboard.jsx";
import LenderDashboard from "./LenderDashboard.jsx";
import "./Portal.css";
import "./Dashboard.css";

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

    return <Dashboard user={user} onLogout={handleLogout} />;
}

export default Portal;
