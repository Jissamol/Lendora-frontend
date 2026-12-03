import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PasswordField } from "./AuthFlows.jsx";
import "./Login.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/login/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: email.trim().toLowerCase(), password }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Unable to log in with those details.");
            }

            localStorage.setItem("accessToken", data.access_token);
            localStorage.setItem("refreshToken", data.refresh_token);
            localStorage.setItem("userRole", data.role);
            const destinations = {
                lender: "/lender-portal",
                borrower: "/borrower-portal",
                admin: "/admin-portal",
            };
            navigate(destinations[data.role] || "/borrower-portal");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to log in. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="login-title">
                <Link to="/" className="auth-logo">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <p className="auth-eyebrow">Welcome back</p>
                <h1 id="login-title">Log in to your account</h1>
                <p className="auth-description">Sign in to find and share resources in your community.</p>

                {new URLSearchParams(location.search).has("registered") && (
                    <p className="auth-success" role="status">
                        {new URLSearchParams(location.search).get("verificationEmailSent") === "0"
                            ? "Your account was created, but the verification email could not be sent. Request another email below."
                            : "Your account was created. Verify your email before logging in; check your inbox for the link."}
                    </p>
                )}
                {error && <p className="auth-error" role="alert">{error}</p>}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <label htmlFor="login-email">Email address</label>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />

                    <label htmlFor="login-password">Password</label>
                    <PasswordField
                        id="login-password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                    />

                    <div className="auth-support-links">
                        <Link to="/forgot-password">Forgot password?</Link>
                        <Link to="/resend-verification">Resend verification email</Link>
                    </div>
                    <button className="auth-submit" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Logging in..." : "Log in"}
                    </button>
                </form>

                <p className="auth-switch">
                    Don&apos;t have an account? <Link to="/signup">Create an account</Link>
                </p>
                <p className="auth-admin-link">
                    Administrators sign in here and open the admin dashboard.
                </p>
            </section>
        </main>
    );
}

export default Login;