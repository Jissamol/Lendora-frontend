import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PasswordField } from "./AuthFlows.jsx";
import { API_URL } from "../auth/apiConfig.js";
import { readJsonSafely } from "../auth/errors.js";
import "./Login.css";

function Signup() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("borrower");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const nextErrors = {};
        if (!name.trim()) {
            nextErrors.name = "Enter your full name.";
        }
        const trimmedEmail = email.trim();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            nextErrors.email = "Enter a valid email address.";
        }
        if (password.length < 8) {
            nextErrors.password = "Password must be at least 8 characters.";
        }
        if (!confirmPassword) {
            nextErrors.confirmPassword = "Confirm your password.";
        } else if (password !== confirmPassword) {
            nextErrors.confirmPassword = "Passwords do not match.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            const focusOrder = [
                ["name", "signup-name"],
                ["email", "signup-email"],
                ["password", "signup-password"],
                ["confirmPassword", "signup-confirm-password"],
            ];
            const firstInvalid = focusOrder.find(([key]) => nextErrors[key]);
            if (firstInvalid) document.getElementById(firstInvalid[1])?.focus();
            return;
        }

        setFieldErrors({});
        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/signup/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim(), email: trimmedEmail, role, password, confirm_password: confirmPassword }),
            });
            const data = await readJsonSafely(response);

            if (!response.ok) {
                const firstError = data && typeof data === "object"
                    ? Object.values(data).flat(Infinity).find((value) => typeof value === "string")
                    : "";
                throw new Error(firstError || "Unable to create your account.");
            }

            navigate("/login?registered=1");
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to create your account. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page" id="main-content" tabIndex={-1}>
            <section className="auth-card" aria-labelledby="signup-title">
                <Link to="/" className="auth-logo" aria-label="Lendora home">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <p className="auth-eyebrow">Join your community</p>
                <h1 id="signup-title">Create your account</h1>
                <p className="auth-description">Sign up to borrow, lend, and share nearby.</p>

                {error && <p className="auth-error" role="alert">{error}</p>}

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <label htmlFor="signup-name">Full name</label>
                    <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={name}
                        aria-invalid={Boolean(fieldErrors.name) || undefined}
                        aria-describedby={fieldErrors.name ? "signup-name-error" : undefined}
                        onChange={(event) => {
                            setName(event.target.value);
                            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: "" }));
                        }}
                    />
                    {fieldErrors.name && <p id="signup-name-error" className="field-error" role="alert">{fieldErrors.name}</p>}

                    <label htmlFor="signup-email">Email address</label>
                    <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        maxLength={150}
                        required
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email) || undefined}
                        aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                        }}
                    />
                    {fieldErrors.email && <p id="signup-email-error" className="field-error" role="alert">{fieldErrors.email}</p>}

                    <label htmlFor="signup-role">I want to join as</label>
                    <select
                        id="signup-role"
                        required
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                    >
                        <option value="borrower">Borrower</option>
                        <option value="lender">Lender</option>
                    </select>

                    <label htmlFor="signup-password">Password</label>
                    <PasswordField
                        id="signup-password"
                        autoComplete="new-password"
                        minLength={8}
                        value={password}
                        ariaInvalid={Boolean(fieldErrors.password)}
                        ariaDescribedBy={fieldErrors.password ? "signup-password-error signup-password-hint" : "signup-password-hint"}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                        }}
                    />
                    <p id="signup-password-hint" className="field-hint">Use at least 8 characters.</p>
                    {fieldErrors.password && <p id="signup-password-error" className="field-error" role="alert">{fieldErrors.password}</p>}

                    <label htmlFor="signup-confirm-password">Confirm password</label>
                    <PasswordField
                        id="signup-confirm-password"
                        autoComplete="new-password"
                        minLength={8}
                        value={confirmPassword}
                        ariaInvalid={Boolean(fieldErrors.confirmPassword)}
                        ariaDescribedBy={fieldErrors.confirmPassword ? "signup-confirm-password-error" : undefined}
                        onChange={(event) => {
                            setConfirmPassword(event.target.value);
                            if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                        }}
                    />
                    {fieldErrors.confirmPassword && <p id="signup-confirm-password-error" className="field-error" role="alert">{fieldErrors.confirmPassword}</p>}

                    <button className="auth-submit" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Creating account..." : "Create account"}
                    </button>
                </form>

                <p className="auth-switch">
                    Already have an account? <Link to="/login">Log in</Link>
                </p>
            </section>
        </main>
    );
}

export default Signup;