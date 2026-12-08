import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { API_URL } from "../auth/api.js";
import { readJsonSafely } from "../auth/errors.js";
import "./Login.css";

function getErrorMessage(data, fallback) {
    if (typeof data?.detail === "string") return data.detail;
    if (data && typeof data === "object") {
        const message = Object.values(data).flat(Infinity).find((value) => typeof value === "string");
        if (message) return message;
    }
    return fallback;
}

async function postAuth(path, payload) {
    const response = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await readJsonSafely(response);
    if (!response.ok) throw new Error(getErrorMessage(data, "Unable to complete the request. Please try again."));
    return data || {};
}

export function PasswordField({
    id,
    value,
    onChange,
    autoComplete,
    minLength,
    required = true,
    ariaInvalid,
    ariaDescribedBy,
}) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;

    return (
        <div className="auth-password-field">
            <input
                id={id}
                type={visible ? "text" : "password"}
                value={value}
                onChange={onChange}
                autoComplete={autoComplete}
                minLength={minLength}
                required={required}
                aria-invalid={ariaInvalid || undefined}
                aria-describedby={ariaDescribedBy || undefined}
            />
            <button
                type="button"
                className="auth-password-toggle"
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                onClick={() => setVisible((current) => !current)}
            >
                <Icon size={18} aria-hidden="true" />
            </button>
        </div>
    );
}

function AuthFlowPage({ eyebrow, title, description, children }) {
    return (
        <main className="auth-page" id="main-content" tabIndex={-1}>
            <section className="auth-card" aria-labelledby="auth-flow-title">
                <Link to="/" className="auth-logo" aria-label="Lendora home">
                    <span className="logo-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <p className="auth-eyebrow">{eyebrow}</p>
                <h1 id="auth-flow-title">{title}</h1>
                <p className="auth-description">{description}</p>
                {children}
            </section>
        </main>
    );
}

export function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get("token") || "";
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const data = await postAuth("/api/auth/verify-email/", { token });
            setNotice(data.detail);
            navigate("/verify-email", { replace: true });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "This verification link is invalid or expired.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthFlowPage
            eyebrow="Email verification"
            title="Verify your email"
            description="Confirm the email address for your Lendora account to finish setting it up."
        >
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            {!notice && (
                <form className="auth-form" onSubmit={submit}>
                    <button className="auth-submit" type="submit" disabled={busy || !token}>
                        {busy ? "Verifying..." : "Verify email address"}
                    </button>
                    {!token && <p className="auth-error" role="alert">This verification link is missing its token.</p>}
                </form>
            )}
            <p className="auth-switch">
                Need another link? <Link to="/resend-verification">Resend verification email</Link>
            </p>
            <p className="auth-switch">
                <Link to="/login">Return to login</Link>
            </p>
        </AuthFlowPage>
    );
}

export function ResendVerificationEmailPage() {
    const [email, setEmail] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const trimmed = email.trim();
        if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setFieldError("Enter a valid email address.");
            document.getElementById("resend-email")?.focus();
            return;
        }
        setFieldError("");
        setBusy(true);
        try {
            const data = await postAuth("/api/auth/resend-verification/", { email: trimmed });
            setNotice(data.detail);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to request a verification email.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthFlowPage
            eyebrow="Email verification"
            title="Resend verification"
            description="Enter your email and we’ll send a new verification link if your account needs one."
        >
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            <form className="auth-form" onSubmit={submit} noValidate>
                <label htmlFor="resend-email">Email address</label>
                <input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    maxLength={150}
                    required
                    value={email}
                    aria-invalid={Boolean(fieldError) || undefined}
                    aria-describedby={fieldError ? "resend-email-error" : undefined}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldError) setFieldError("");
                    }}
                />
                {fieldError && <p id="resend-email-error" className="field-error" role="alert">{fieldError}</p>}
                <button className="auth-submit" type="submit" disabled={busy}>
                    {busy ? "Sending..." : "Send verification email"}
                </button>
            </form>
            <p className="auth-switch"><Link to="/login">Return to login</Link></p>
        </AuthFlowPage>
    );
}

export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const trimmed = email.trim();
        if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setFieldError("Enter a valid email address.");
            document.getElementById("reset-request-email")?.focus();
            return;
        }
        setFieldError("");
        setBusy(true);
        try {
            const data = await postAuth("/api/auth/password-reset/request/", { email: trimmed });
            setNotice(data.detail);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to request a password reset.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthFlowPage
            eyebrow="Account recovery"
            title="Forgot your password?"
            description="Enter the email address associated with your account to request a password reset."
        >
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            <form className="auth-form" onSubmit={submit} noValidate>
                <label htmlFor="reset-request-email">Email address</label>
                <input
                    id="reset-request-email"
                    type="email"
                    autoComplete="email"
                    maxLength={150}
                    required
                    value={email}
                    aria-invalid={Boolean(fieldError) || undefined}
                    aria-describedby={fieldError ? "reset-request-email-error" : undefined}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        if (fieldError) setFieldError("");
                    }}
                />
                {fieldError && <p id="reset-request-email-error" className="field-error" role="alert">{fieldError}</p>}
                <button className="auth-submit" type="submit" disabled={busy}>
                    {busy ? "Sending..." : "Send reset link"}
                </button>
            </form>
            <p className="auth-switch"><Link to="/login">Return to login</Link></p>
        </AuthFlowPage>
    );
}

export function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const uid = searchParams.get("uid") || "";
    const token = searchParams.get("token") || "";
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const nextErrors = {};
        if (password.length < 8) {
            nextErrors.password = "Password must be at least 8 characters.";
        }
        if (password !== confirmPassword) {
            nextErrors.confirmPassword = "Passwords do not match.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            document.getElementById(nextErrors.password ? "new-password" : "confirm-new-password")?.focus();
            return;
        }
        setFieldErrors({});
        setBusy(true);
        try {
            const data = await postAuth("/api/auth/password-reset/confirm/", {
                uid,
                token,
                new_password: password,
                confirm_password: confirmPassword,
            });
            setNotice(data.detail);
            setPassword("");
            setConfirmPassword("");
            navigate("/reset-password", { replace: true });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "This reset link is invalid or expired.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthFlowPage
            eyebrow="Account recovery"
            title="Choose a new password"
            description="Use a strong password you don’t use for another account."
        >
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            {!notice && (
                <form className="auth-form" onSubmit={submit} noValidate>
                    <label htmlFor="new-password">New password</label>
                    <PasswordField
                        id="new-password"
                        value={password}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                        }}
                        autoComplete="new-password"
                        minLength={8}
                        ariaInvalid={Boolean(fieldErrors.password)}
                        ariaDescribedBy={fieldErrors.password ? "new-password-error new-password-hint" : "new-password-hint"}
                    />
                    <p id="new-password-hint" className="field-hint">Use at least 8 characters.</p>
                    {fieldErrors.password && <p id="new-password-error" className="field-error" role="alert">{fieldErrors.password}</p>}
                    <label htmlFor="confirm-new-password">Confirm new password</label>
                    <PasswordField
                        id="confirm-new-password"
                        value={confirmPassword}
                        onChange={(event) => {
                            setConfirmPassword(event.target.value);
                            if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                        }}
                        autoComplete="new-password"
                        minLength={8}
                        ariaInvalid={Boolean(fieldErrors.confirmPassword)}
                        ariaDescribedBy={fieldErrors.confirmPassword ? "confirm-new-password-error" : undefined}
                    />
                    {fieldErrors.confirmPassword && <p id="confirm-new-password-error" className="field-error" role="alert">{fieldErrors.confirmPassword}</p>}
                    <button className="auth-submit" type="submit" disabled={busy || !uid || !token}>
                        {busy ? "Updating password..." : "Reset password"}
                    </button>
                    {(!uid || !token) && (
                        <p className="auth-error" role="alert">This password reset link is incomplete.</p>
                    )}
                </form>
            )}
            <p className="auth-switch">
                Need a new reset link? <Link to="/forgot-password">Request another</Link>
            </p>
            <p className="auth-switch"><Link to="/login">Return to login</Link></p>
        </AuthFlowPage>
    );
}
