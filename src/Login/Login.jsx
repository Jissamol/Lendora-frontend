import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PasswordField } from "./AuthFlows.jsx";
import { API_URL } from "../auth/apiConfig.js";
import { readJsonSafely } from "../auth/errors.js";
import "./Login.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        const nextErrors = {};
        const trimmedEmail = email.trim();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            nextErrors.email = "Enter a valid email address.";
        }
        if (!password) {
            nextErrors.password = "Enter your password.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            document.getElementById(nextErrors.email ? "login-email" : "login-password")?.focus();
            return;
        }
        setFieldErrors({});
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/login/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: trimmedEmail.toLowerCase(), password }),
            });
            const data = await readJsonSafely(response);

            if (!response.ok || !data) {
                throw new Error(data?.detail || "Unable to log in with those details.");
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
        <main className="auth-page" id="main-content" tabIndex={-1}>
            <section className="auth-card" aria-labelledby="login-title">
                <Link to="/" className="auth-logo" aria-label="Lendora home">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <p className="auth-eyebrow">Welcome back</p>
                <h1 id="login-title">Log in to your account</h1>
                <p className="auth-description">Sign in to find and share resources in your community.</p>

                {new URLSearchParams(location.search).has("registered") && (
                    <p className="auth-success" role="status">
                        Your account has been created. You can log in now.
                    </p>
                )}
                {error && <p className="auth-error" role="alert">{error}</p>}

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <label htmlFor="login-email">Email address</label>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email) || undefined}
                        aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                        }}
                    />
                    {fieldErrors.email && <p id="login-email-error" className="field-error" role="alert">{fieldErrors.email}</p>}

                    <label htmlFor="login-password">Password</label>
                    <PasswordField
                        id="login-password"
                        autoComplete="current-password"
                        value={password}
                        ariaInvalid={Boolean(fieldErrors.password)}
                        ariaDescribedBy={fieldErrors.password ? "login-password-error" : undefined}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                        }}
                    />
                    {fieldErrors.password && <p id="login-password-error" className="field-error" role="alert">{fieldErrors.password}</p>}

                    <div className="auth-support-links">
                        <Link to="/forgot-password">Forgot password?</Link>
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