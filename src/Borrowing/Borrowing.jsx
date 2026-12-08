import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import { EmptyState, StatusPill } from "../Portal/DashboardLayout.jsx";
import { BorrowRequestReviewPanel } from "../Reviews/Reviews.jsx";
import { LoadingState } from "../UI/Feedback.jsx";
import "./Borrowing.css";

const DASHBOARDS = {
    borrower: "/borrower-portal",
    lender: "/lender-portal",
    admin: "/admin-portal",
};
const EMPTY_PAGE = { count: 0, results: [], next: null, previous: null };

function todayInputValue() {
    const today = new Date();
    const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
}

function minimumReturnDate(startDate) {
    if (!startDate) return todayInputValue();
    const date = new Date(`${startDate}T00:00:00`);
    date.setDate(date.getDate() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatRequestDate(value) {
    return new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

export function BorrowRequestForm({ resource, onCancel, onSuccess }) {
    const [form, setForm] = useState({
        start_date: "",
        expected_return_date: "",
        message: "",
        purpose: "",
    });
    const [fieldErrors, setFieldErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            [name]: value,
            ...(name === "start_date" && current.expected_return_date <= value
                ? { expected_return_date: "" }
                : {}),
        }));
        if (fieldErrors[name]) {
            setFieldErrors((current) => ({ ...current, [name]: "" }));
        }
    }

    async function submitRequest(event) {
        event.preventDefault();
        setError("");
        const nextErrors = {};
        const today = todayInputValue();
        if (!form.start_date) {
            nextErrors.start_date = "Choose a start date.";
        } else if (form.start_date < today) {
            nextErrors.start_date = "Start date cannot be in the past.";
        }
        if (!form.expected_return_date) {
            nextErrors.expected_return_date = "Choose an expected return date.";
        } else if (form.start_date && form.expected_return_date <= form.start_date) {
            nextErrors.expected_return_date = "Return date must be after the start date.";
        }
        if (!form.message.trim()) {
            nextErrors.message = "Write a short message to the lender.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            const firstKey = ["start_date", "expected_return_date", "message"].find((key) => nextErrors[key]);
            if (firstKey) document.getElementById(`borrow-${firstKey}`)?.focus();
            return;
        }
        setFieldErrors({});
        setBusy(true);
        try {
            const { data } = await api.post("/api/borrow-requests/", {
                resource_id: resource.id,
                ...form,
                message: form.message.trim(),
            });
            onSuccess(data);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="borrow-request-form" onSubmit={submitRequest} noValidate>
            <h3>Request to borrow</h3>
            <p className="borrow-form-resource">{resource.title} · {resource.category?.name}</p>
            {error && <p className="borrow-notice error" role="alert">{error}</p>}
            <label htmlFor="borrow-start_date">
                Requested start date
                <input
                    id="borrow-start_date"
                    name="start_date"
                    type="date"
                    min={todayInputValue()}
                    value={form.start_date}
                    onChange={updateField}
                    required
                    aria-invalid={Boolean(fieldErrors.start_date) || undefined}
                    aria-describedby={fieldErrors.start_date ? "borrow-start-date-error" : undefined}
                />
                {fieldErrors.start_date && <p id="borrow-start-date-error" className="field-error" role="alert">{fieldErrors.start_date}</p>}
            </label>
            <label htmlFor="borrow-expected_return_date">
                Expected return date
                <input
                    id="borrow-expected_return_date"
                    name="expected_return_date"
                    type="date"
                    min={minimumReturnDate(form.start_date)}
                    value={form.expected_return_date}
                    onChange={updateField}
                    required
                    aria-invalid={Boolean(fieldErrors.expected_return_date) || undefined}
                    aria-describedby={fieldErrors.expected_return_date ? "borrow-return-date-error" : undefined}
                />
                {fieldErrors.expected_return_date && <p id="borrow-return-date-error" className="field-error" role="alert">{fieldErrors.expected_return_date}</p>}
            </label>
            <label htmlFor="borrow-message">
                Message to the lender
                <textarea
                    id="borrow-message"
                    name="message"
                    rows="3"
                    maxLength="1000"
                    value={form.message}
                    onChange={updateField}
                    required
                    aria-invalid={Boolean(fieldErrors.message) || undefined}
                    aria-describedby={fieldErrors.message ? "borrow-message-error" : undefined}
                />
                {fieldErrors.message && <p id="borrow-message-error" className="field-error" role="alert">{fieldErrors.message}</p>}
            </label>
            <label htmlFor="borrow-purpose">
                Borrowing purpose <span className="borrow-optional">(optional)</span>
                <textarea
                    id="borrow-purpose"
                    name="purpose"
                    rows="2"
                    maxLength="500"
                    value={form.purpose}
                    onChange={updateField}
                />
            </label>
            <div className="borrow-form-actions">
                <button className="resource-button primary" type="submit" disabled={busy}>
                    {busy ? "Sending request…" : "Send borrow request"}
                </button>
                <button className="resource-button secondary" type="button" onClick={onCancel} disabled={busy}>
                    Cancel
                </button>
            </div>
        </form>
    );
}

export function BorrowRequestsPanel({ mode, group = "", title }) {
    const scopeKey = `${mode}:${group}`;
    const [pageState, setPageState] = useState({ scope: scopeKey, page: 1 });
    const [result, setResult] = useState({ key: "", data: EMPTY_PAGE, error: "" });
    const [actionError, setActionError] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [refresh, setRefresh] = useState(0);
    const page = pageState.scope === scopeKey ? pageState.page : 1;
    const endpoint = mode === "lender"
        ? "/api/borrow-requests/incoming/"
        : "/api/borrow-requests/";
    const requestKey = `${endpoint}:${group}:${page}:${refresh}`;
    const loading = result.key !== requestKey;
    const data = loading ? EMPTY_PAGE : result.data;
    const error = loading ? "" : result.error;

    useEffect(() => {
        let current = true;
        api.get(endpoint, { params: { page, ...(group ? { group } : {}) } })
            .then(({ data: response }) => {
                if (current) setResult({ key: requestKey, data: response, error: "" });
            })
            .catch((requestError) => {
                if (current) {
                    setResult({
                        key: requestKey,
                        data: EMPTY_PAGE,
                        error: getErrorMessage(requestError),
                    });
                }
            });
        return () => {
            current = false;
        };
    }, [endpoint, group, page, refresh, requestKey]);

    async function performAction(requestId, action) {
        setBusyId(requestId);
        setActionError("");
        try {
            await api.post(`/api/borrow-requests/${requestId}/${action}/`);
            setRefresh((value) => value + 1);
        } catch (requestError) {
            setActionError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    if (loading) return <LoadingState label="Loading borrow requests…" />;
    if (error) return <p className="borrow-notice error" role="alert">{error}</p>;

    return (
        <section className="borrow-requests">
            {title && <h2>{title}</h2>}
            {actionError && <p className="borrow-notice error" role="alert">{actionError}</p>}
            {!data.results.length ? (
                <EmptyState
                    title={mode === "lender" ? "No requests in this view" : "No requests in this view"}
                    detail={group === "loans"
                        ? "Approved and active borrowings will appear here."
                        : group === "history"
                            ? "Completed, declined and cancelled requests will appear here."
                            : "Requests will appear here when you submit one or a neighbor requests your resource."}
                />
            ) : (
                <ul className="record-list borrow-record-list">
                    {data.results.map((request) => (
                        <BorrowRequestRow
                            key={request.id}
                            request={request}
                            mode={mode}
                            busy={busyId === request.id}
                            onAction={performAction}
                        />
                    ))}
                </ul>
            )}
            {(data.previous || data.next) && (
                <div className="borrow-pagination">
                    <span>{data.count} request{data.count === 1 ? "" : "s"}</span>
                    <div className="row-actions">
                        <button
                            className="secondary-action"
                            type="button"
                            disabled={!data.previous}
                            onClick={() => setPageState({ scope: scopeKey, page: Math.max(1, page - 1) })}
                        >
                            Previous
                        </button>
                        <button
                            className="secondary-action"
                            type="button"
                            disabled={!data.next}
                            onClick={() => setPageState({ scope: scopeKey, page: page + 1 })}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

function BorrowRequestRow({ request, mode, busy, onAction }) {
    const resource = request.resource;
    const person = mode === "lender" ? request.borrower : request.lender;
    const dateRange = `${request.start_date} – ${request.expected_return_date}`;

    return (
        <li className="borrow-record">
            <div className="borrow-record-main">
                <strong>{resource.title}</strong>
                <p>{person?.name || "Lendora member"} · {resource.location}</p>
                <p>Requested {formatRequestDate(request.created_at)} · Borrowing {dateRange}</p>
                <p className="record-note">{request.message}</p>
                {request.purpose && <p className="record-note">Purpose: {request.purpose}</p>}
            </div>
            <div className="borrow-record-actions">
                <StatusPill status={request.status} />
                <Link
                    className="secondary-action"
                    to={`/borrow-requests/${request.id}`}
                    aria-label={`View request details for ${resource.title}`}
                >
                    Details
                </Link>
                {mode === "lender" && request.status === "pending" && (
                    <>
                        <button
                            className="primary-action"
                            type="button"
                            disabled={busy}
                            aria-label={`Approve borrow request for ${resource.title}`}
                            onClick={() => onAction(request.id, "approve")}
                        >
                            Approve
                        </button>
                        <button
                            className="danger-action"
                            type="button"
                            disabled={busy}
                            aria-label={`Reject borrow request for ${resource.title}`}
                            onClick={() => onAction(request.id, "reject")}
                        >
                            Reject
                        </button>
                    </>
                )}
                {mode === "borrower" && request.status === "pending" && (
                    <button
                        className="danger-action"
                        type="button"
                        disabled={busy}
                        aria-label={`Cancel borrow request for ${resource.title}`}
                        onClick={() => onAction(request.id, "cancel")}
                    >
                        Cancel request
                    </button>
                )}
                {mode === "borrower"
                    && (request.can_confirm_collection ?? (
                        request.status === "approved"
                        && request.start_date <= todayInputValue()
                        && request.expected_return_date >= todayInputValue()
                    )) && (
                        <button
                            className="primary-action"
                            type="button"
                            disabled={busy}
                            aria-label={`Confirm collection for ${resource.title}`}
                            onClick={() => onAction(request.id, "start")}
                        >
                            Confirm collection
                        </button>
                    )}
                {mode === "borrower" && ["active", "overdue"].includes(request.status) && (
                    <button
                        className="primary-action"
                        type="button"
                        disabled={busy}
                        aria-label={`Request return for ${resource.title}`}
                        onClick={() => onAction(request.id, "return")}
                    >
                        Request return
                    </button>
                )}
                {mode === "lender" && request.status === "return_requested" && (
                    <button
                        className="primary-action"
                        type="button"
                        disabled={busy}
                        aria-label={`Confirm return for ${resource.title}`}
                        onClick={() => onAction(request.id, "complete")}
                    >
                        Confirm return
                    </button>
                )}
            </div>
        </li>
    );
}

export function BorrowRequestDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [request, setRequest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [disputeData, setDisputeData] = useState({ results: [], can_report: false });
    const [disputeDraft, setDisputeDraft] = useState({
        subject: "",
        description: "",
        condition_before: "",
        condition_after: "",
    });
    const [disputeBusy, setDisputeBusy] = useState(false);
    const [disputeFieldErrors, setDisputeFieldErrors] = useState({});
    const [disputeError, setDisputeError] = useState("");
    const role = localStorage.getItem("userRole");
    const dashboard = DASHBOARDS[role] || "/";

    useEffect(() => {
        let current = true;
        api.get(`/api/borrow-requests/${id}/`)
            .then(({ data }) => {
                if (!current) return null;
                setRequest(data);
                if (data?.resource?.title) {
                    document.title = `${data.resource.title} — Borrow request — Lendora`;
                }
                setDisputeDraft((draft) => ({
                    ...draft,
                    condition_before: draft.condition_before || data.resource.condition,
                }));
                return api.get(`/api/borrow-requests/${id}/disputes/`);
            })
            .then((response) => {
                if (current && response) setDisputeData(response.data);
            })
            .catch((requestError) => {
                if (current) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, [id]);

    async function performAction(action) {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const { data } = await api.post(`/api/borrow-requests/${id}/${action}/`);
            setRequest(data);
            const { data: updatedDisputes } = await api.get(`/api/borrow-requests/${id}/disputes/`);
            setDisputeData(updatedDisputes);
            setNotice("Borrow request updated.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    async function submitDispute(event) {
        event.preventDefault();
        setDisputeError("");
        setNotice("");
        const nextErrors = {};
        if (!disputeDraft.subject.trim()) nextErrors.subject = "Enter a subject for the issue.";
        if (!disputeDraft.description.trim()) nextErrors.description = "Provide details about the issue.";
        if (Object.keys(nextErrors).length > 0) {
            setDisputeFieldErrors(nextErrors);
            document.getElementById(nextErrors.subject ? "dispute-subject" : "dispute-description")?.focus();
            return;
        }
        setDisputeFieldErrors({});
        setDisputeBusy(true);
        try {
            await api.post(`/api/borrow-requests/${id}/disputes/`, {
                ...disputeDraft,
                subject: disputeDraft.subject.trim(),
                description: disputeDraft.description.trim(),
            });
            const { data } = await api.get(`/api/borrow-requests/${id}/disputes/`);
            setDisputeData(data);
            setNotice("Condition or damage report submitted.");
        } catch (requestError) {
            setDisputeError(getErrorMessage(requestError));
        } finally {
            setDisputeBusy(false);
        }
    }

    const lender = request?.viewer_is_lender;
    const canConfirmCollection = request?.can_confirm_collection ?? (
        request?.viewer_is_borrower
        && request?.status === "approved"
        && request?.start_date <= todayInputValue()
        && request?.expected_return_date >= todayInputValue()
    );
    const action = lender
        ? request?.status === "pending"
            ? ["approve", "reject"]
            : request?.status === "return_requested"
                ? ["complete"]
                : []
        : request?.viewer_is_borrower && request?.status === "pending"
            ? ["cancel"]
            : canConfirmCollection
                ? ["start"]
            : request?.viewer_is_borrower && ["active", "overdue"].includes(request?.status)
                ? ["return"]
                : [];
    const actionLabels = {
        approve: "Approve request",
        reject: "Reject request",
        cancel: "Cancel request",
        start: "Confirm collection",
        return: "Request return",
        complete: "Confirm return",
    };

    return (
        <div className="borrow-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="borrow-page-header">
                <Link to="/" className="resource-brand" aria-label="Lendora home">
                    <span className="resource-brand-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <Link className="secondary-action" to={dashboard}>Dashboard</Link>
            </header>
            <main className="borrow-detail-card" id="main-content" tabIndex={-1}>
                {loading ? (
                    <LoadingState label="Loading request details…" />
                ) : error && !request ? (
                    <p className="borrow-notice error" role="alert">{error}</p>
                ) : request && (
                    <>
                        <div className="borrow-detail-heading">
                            <div>
                                <p className="resource-kicker">Borrowing request</p>
                                <h1>{request.resource.title}</h1>
                            </div>
                            <StatusPill status={request.status} />
                        </div>
                        {error && <p className="borrow-notice error" role="alert">{error}</p>}
                        {notice && <p className="borrow-notice success" role="status">{notice}</p>}
                        <dl className="borrow-detail-facts">
                            <div><dt>Category</dt><dd>{request.resource.category?.name}</dd></div>
                            <div><dt>Area</dt><dd>{request.resource.location}</dd></div>
                            <div><dt>Borrower</dt><dd>
                                {request.borrower_profile_id
                                    ? <Link to={`/profiles/${request.borrower_profile_id}`}>{request.borrower?.name}</Link>
                                    : request.borrower?.name || "Lendora member"}
                            </dd></div>
                            <div><dt>Lender</dt><dd>
                                {request.lender_profile_id
                                    ? <Link to={`/profiles/${request.lender_profile_id}`}>{request.lender?.name}</Link>
                                    : request.lender?.name || "Lendora member"}
                            </dd></div>
                            <div><dt>Requested</dt><dd>{formatRequestDate(request.created_at)}</dd></div>
                            <div><dt>Borrowing period</dt><dd>{request.start_date} – {request.expected_return_date}</dd></div>
                        </dl>
                        <section className="borrow-detail-message">
                            <h2>Message to the lender</h2>
                            <p>{request.message}</p>
                            {request.purpose && <><h2>Borrowing purpose</h2><p>{request.purpose}</p></>}
                        </section>
                        {request.viewer_is_borrower
                            && request.status === "approved"
                            && !canConfirmCollection
                            && request.start_date > todayInputValue() && (
                                <p className="record-note" role="status">
                                    Collection can be confirmed starting on {request.start_date}.
                                </p>
                            )}
                        <div className="borrow-detail-actions">
                            {action.map((name) => (
                                <button
                                    key={name}
                                    type="button"
                                    disabled={busy}
                                    className={name === "reject" || name === "cancel" ? "danger-action" : "primary-action"}
                                    onClick={() => performAction(name)}
                                >
                                    {busy ? "Updating…" : actionLabels[name]}
                                </button>
                            ))}
                            <Link className="secondary-action" to={`/resources/${request.resource.id}`}>
                                View resource
                            </Link>
                            {["active", "return_requested", "overdue", "completed"].includes(request.status) && (
                                <Link className="secondary-action" to={`/submit-report?borrow_request_id=${request.id}`}>
                                    Report transaction
                                </Link>
                            )}
                            <button className="text-button" type="button" onClick={() => navigate(dashboard)}>
                                Back to dashboard
                            </button>
                        </div>
                        {request.status === "completed" && (request.viewer_is_lender || request.viewer_is_borrower) && (
                            <BorrowRequestReviewPanel requestId={request.id} />
                        )}
                        <section className="borrow-disputes">
                            <h2>Condition and damage reports</h2>
                            <p>Report an issue related to this transaction. Only you and the other transaction participant can view it; community admins can review it.</p>
                            {disputeError && <p className="borrow-notice error" role="alert">{disputeError}</p>}
                            {disputeData.results.map((dispute) => (
                                <article className="borrow-dispute-card" key={dispute.id}>
                                    <div className="borrow-dispute-heading">
                                        <strong>{dispute.subject}</strong>
                                        <StatusPill status={dispute.status} />
                                    </div>
                                    <p>{dispute.description}</p>
                                    <small>
                                        Condition: {dispute.condition_before || "not provided"} → {dispute.condition_after || "not provided"}
                                    </small>
                                    {dispute.resolution && <p><strong>Admin resolution:</strong> {dispute.resolution}</p>}
                                </article>
                            ))}
                            {disputeData.can_report && (
                                <form className="borrow-dispute-form" onSubmit={submitDispute} noValidate>
                                    <h3>Report an issue</h3>
                                    <label htmlFor="dispute-subject">
                                        <span>Subject</span>
                                        <input
                                            id="dispute-subject"
                                            maxLength="160"
                                            value={disputeDraft.subject}
                                            aria-invalid={Boolean(disputeFieldErrors.subject) || undefined}
                                            aria-describedby={disputeFieldErrors.subject ? "dispute-subject-error" : undefined}
                                            onChange={(event) => {
                                                setDisputeDraft((draft) => ({ ...draft, subject: event.target.value }));
                                                if (disputeFieldErrors.subject) setDisputeFieldErrors((prev) => ({ ...prev, subject: "" }));
                                            }}
                                            required
                                        />
                                        {disputeFieldErrors.subject && <p id="dispute-subject-error" className="field-error" role="alert">{disputeFieldErrors.subject}</p>}
                                    </label>
                                    <label htmlFor="dispute-description">
                                        <span>Details</span>
                                        <textarea
                                            id="dispute-description"
                                            rows="4"
                                            maxLength="2000"
                                            value={disputeDraft.description}
                                            aria-invalid={Boolean(disputeFieldErrors.description) || undefined}
                                            aria-describedby={disputeFieldErrors.description ? "dispute-description-error" : undefined}
                                            onChange={(event) => {
                                                setDisputeDraft((draft) => ({ ...draft, description: event.target.value }));
                                                if (disputeFieldErrors.description) setDisputeFieldErrors((prev) => ({ ...prev, description: "" }));
                                            }}
                                            required
                                        />
                                        {disputeFieldErrors.description && <p id="dispute-description-error" className="field-error" role="alert">{disputeFieldErrors.description}</p>}
                                    </label>
                                    <div className="borrow-dispute-condition-fields">
                                        <label>
                                            <span>Condition before borrowing</span>
                                            <select
                                                value={disputeDraft.condition_before}
                                                onChange={(event) => setDisputeDraft((draft) => ({ ...draft, condition_before: event.target.value }))}
                                            >
                                                <option value="">Not provided</option>
                                                <option value="new">New</option>
                                                <option value="like_new">Like new</option>
                                                <option value="good">Good</option>
                                                <option value="fair">Fair</option>
                                                <option value="damaged">Damaged</option>
                                                <option value="missing">Missing</option>
                                            </select>
                                        </label>
                                        <label>
                                            <span>Condition after borrowing</span>
                                            <select
                                                value={disputeDraft.condition_after}
                                                onChange={(event) => setDisputeDraft((draft) => ({ ...draft, condition_after: event.target.value }))}
                                            >
                                                <option value="">Not provided</option>
                                                <option value="new">New</option>
                                                <option value="like_new">Like new</option>
                                                <option value="good">Good</option>
                                                <option value="fair">Fair</option>
                                                <option value="damaged">Damaged</option>
                                                <option value="missing">Missing</option>
                                            </select>
                                        </label>
                                    </div>
                                    <button className="primary-action" type="submit" disabled={disputeBusy}>
                                        {disputeBusy ? "Submitting…" : "Submit report"}
                                    </button>
                                </form>
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}

export default BorrowRequestsPanel;
