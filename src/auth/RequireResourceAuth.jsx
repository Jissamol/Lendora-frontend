import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "./api.js";
import { LoadingState } from "../UI/Feedback.jsx";

export function RequireResourceAuth({ children, admin = false }) {
    const authenticated = Boolean(localStorage.getItem("accessToken"));
    const [verifiedRole, setVerifiedRole] = useState(null);

    useEffect(() => {
        if (!admin || !authenticated) return;
        let active = true;
        api.get("/api/auth/me/")
            .then(({ data }) => {
                if (active) setVerifiedRole(data.role);
            })
            .catch(() => {
                if (active) setVerifiedRole("");
            });
        return () => {
            active = false;
        };
    }, [admin, authenticated]);

    if (!authenticated) return <Navigate to="/login" replace />;
    if (admin && verifiedRole === null) {
        return <main className="resource-page"><LoadingState label="Checking administrator access…" /></main>;
    }
    if (admin && verifiedRole !== "admin") return <Navigate to="/resources" replace />;
    return children;
}