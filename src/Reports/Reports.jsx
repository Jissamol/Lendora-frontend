import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import api from "../auth/api.js";
import { LoadingState } from "../UI/Feedback.jsx";
import "./Reports.css";

const CATEGORIES = [
    { value: "inappropriate_listing", label: "Inappropriate resource listing", target: "resource" },
    { value: "misleading_listing", label: "Misleading resource listing", target: "resource" },
    { value: "suspicious_account", label: "Fake or suspicious account", target: "user" },
    { value: "damaged_resource", label: "Damaged resource", target: "transaction" },
    { value: "non_return", label: "Borrowed resource not returned", target: "transaction" },
    { value: "misconduct", label: "Misconduct during a transaction", target: "transaction" },
    { value: "other", label: "Other platform issue", target: "optional" },
];

const STATUS_LABELS = {
    pending: "Pending",
    under_review: "Under review",
    resolved: "Resolved",
    rejected: "Rejected",
};

function getErrorMessage(error) {
    const data = error.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    if (data && typeof data === "object") {
        const firstError = Object.values(data).flat(Infinity).find((value) => typeof value === "string");
        if (firstError) return firstError;
    }
    return error.message || "Something went wrong. Please try again.";
}

function ReportEvidenceImage({ evidence }) {
    const imageRef = useRef(null);
    const [shouldLoad, setShouldLoad] = useState(() => typeof IntersectionObserver === "undefined");
    const [imageUrl, setImageUrl] = useState("");
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const image = imageRef.current;
        if (!image) return undefined;
        if (typeof IntersectionObserver === "undefined") return undefined;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setShouldLoad(true);
                observer.disconnect();
            }
        }, { rootMargin: "200px" });
        observer.observe(image);
        return () => {
            observer.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!shouldLoad) return undefined;
        let active = true;
        let objectUrl = "";
        api.get(evidence.image_url, { responseType: "blob" })
            .then(({ data }) => {
                objectUrl = URL.createObjectURL(data);
                if (active) setImageUrl(objectUrl);
                else URL.revokeObjectURL(objectUrl);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [evidence.image_url, shouldLoad]);

    return (
        <div
            className="report-evidence-frame"
            ref={imageRef}
            role={failed ? "img" : undefined}
            aria-label={failed ? "Evidence could not be loaded" : undefined}
        >
            {imageUrl ? (
                <img src={imageUrl} alt="Report evidence" loading="lazy" decoding="async" />
            ) : failed ? (
                <span>Evidence unavailable</span>
            ) : (
                <span className="report-evidence-placeholder" aria-hidden="true" />
            )}
        </div>
    );
}

function EvidenceGallery({ evidence }) {
    if (!evidence?.length) return null;
    return (
        <div className="report-evidence-gallery">
            {evidence.map((item) => <ReportEvidenceImage key={item.id} evidence={item} />)}
        </div>
    );
}

function ReportShell({ children }) {
    const { pathname } = useLocation();
    return (
        <div className="report-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="report-topbar">
                <Link to="/" className="report-brand" aria-label="Lendora home">
                    <span aria-hidden="true">L</span>Lendora
                </Link>
                <nav aria-label="Report navigation">
                    <Link to="/resources" aria-current={pathname === "/resources" ? "page" : undefined}>Browse resources</Link>
                    <Link to="/my-reports" aria-current={pathname === "/my-reports" ? "page" : undefined}>My reports</Link>
                </nav>
            </header>
            <main id="main-content" tabIndex={-1}>
                {children}
            </main>
        </div>
    );
}

export function SubmitReportPage() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [category, setCategory] = useState(() => (
        params.has("resource_id")
            ? "inappropriate_listing"
            : params.has("reported_user_id")
                ? "suspicious_account"
                : params.has("borrow_request_id")
                    ? "misconduct"
                    : "other"
    ));
    const [resourceId, setResourceId] = useState(params.get("resource_id") || "");
    const [reportedUserId, setReportedUserId] = useState(params.get("reported_user_id") || "");
    const [borrowRequestId, setBorrowRequestId] = useState(params.get("borrow_request_id") || "");
    const [description, setDescription] = useState("");
    const [files, setFiles] = useState([]);
    const [previews, setPreviews] = useState([]);
    const previewUrls = useRef(new Set());
    const [busy, setBusy] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const selectedCategory = useMemo(
        () => CATEGORIES.find((item) => item.value === category),
        [category],
    );

    useEffect(() => () => {
        previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    }, []);

    function updateFiles(fileList) {
        const selected = Array.from(fileList || []);
        if (selected.length > 5) {
            setError("Choose no more than five evidence images.");
            return;
        }
        if (selected.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
            setError("Choose JPEG, PNG, or WebP evidence images.");
            return;
        }
        if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
            setError("Each evidence image must be 5 MB or smaller.");
            return;
        }
        setError("");
        previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
        previewUrls.current.clear();
        const urls = selected.map((file) => URL.createObjectURL(file));
        urls.forEach((url) => previewUrls.current.add(url));
        setFiles(selected);
        setPreviews(urls);
    }

    function removeFile(index) {
        const url = previews[index];
        URL.revokeObjectURL(url);
        previewUrls.current.delete(url);
        setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
        setPreviews((current) => current.filter((_, previewIndex) => previewIndex !== index));
    }

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const nextErrors = {};
        if (categoryTarget === "resource" && !String(resourceId).trim()) {
            nextErrors.resourceId = "Enter the resource ID you are reporting.";
        }
        if (categoryTarget === "user" && !String(reportedUserId).trim()) {
            nextErrors.reportedUserId = "Enter the account ID you are reporting.";
        }
        if (categoryTarget === "transaction" && !String(borrowRequestId).trim()) {
            nextErrors.borrowRequestId = "Enter the borrow request ID you are reporting.";
        }
        if (!description.trim()) {
            nextErrors.description = "Describe the issue so we can review your report.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            const firstId = nextErrors.resourceId
                ? "report-resource-id"
                : nextErrors.reportedUserId
                    ? "report-user-id"
                    : nextErrors.borrowRequestId
                        ? "report-borrow-id"
                        : "report-description";
            document.getElementById(firstId)?.focus();
            return;
        }
        setFieldErrors({});
        setBusy(true);
        const payload = new FormData();
        payload.append("category", category);
        payload.append("description", description.trim());
        if (categoryTarget === "resource" && resourceId) payload.append("resource_id", resourceId);
        if (categoryTarget === "user" && reportedUserId) payload.append("reported_user_id", reportedUserId);
        if (categoryTarget === "transaction" && borrowRequestId) payload.append("borrow_request_id", borrowRequestId);
        if (categoryTarget === "optional") {
            if (resourceId) payload.append("resource_id", resourceId);
            if (reportedUserId) payload.append("reported_user_id", reportedUserId);
            if (borrowRequestId) payload.append("borrow_request_id", borrowRequestId);
        }
        files.forEach((file) => payload.append("evidence", file));
        try {
            await api.post("/api/reports/", payload);
            setNotice("Your report has been submitted securely.");
            navigate("/my-reports", { state: { notice: "Your report has been submitted securely." } });
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    const categoryTarget = selectedCategory?.target;
    return (
        <ReportShell>
            <div className="report-content">
                <header className="report-heading">
                    <p className="report-eyebrow">Community safety</p>
                    <h1>Submit a report</h1>
                    <p>Reports are visible only to you and authorized community administrators.</p>
                </header>
                <form className="report-form" onSubmit={submit} noValidate>
                    {error && <p className="report-message error" role="alert">{error}</p>}
                    {notice && <p className="report-message success" role="status">{notice}</p>}
                    <label htmlFor="report-category">
                        <span>What would you like to report?</span>
                        <select
                            id="report-category"
                            value={category}
                            onChange={(event) => {
                                setCategory(event.target.value);
                                setFieldErrors({});
                            }}
                            required
                        >
                            {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </select>
                    </label>
                    {(categoryTarget === "resource" || (categoryTarget === "optional" && resourceId)) && (
                        <label htmlFor="report-resource-id">
                            <span>Resource ID</span>
                            <input
                                id="report-resource-id"
                                type="number"
                                min="1"
                                value={resourceId}
                                onChange={(event) => {
                                    setResourceId(event.target.value);
                                    if (fieldErrors.resourceId) setFieldErrors((prev) => ({ ...prev, resourceId: "" }));
                                }}
                                required={categoryTarget === "resource"}
                                aria-invalid={Boolean(fieldErrors.resourceId) || undefined}
                                aria-describedby={fieldErrors.resourceId ? "report-resource-id-error" : undefined}
                            />
                            {fieldErrors.resourceId && <p id="report-resource-id-error" className="field-error" role="alert">{fieldErrors.resourceId}</p>}
                        </label>
                    )}
                    {(categoryTarget === "user" || (categoryTarget === "optional" && reportedUserId)) && (
                        <label htmlFor="report-user-id">
                            <span>Account ID</span>
                            <input
                                id="report-user-id"
                                type="number"
                                min="1"
                                value={reportedUserId}
                                onChange={(event) => {
                                    setReportedUserId(event.target.value);
                                    if (fieldErrors.reportedUserId) setFieldErrors((prev) => ({ ...prev, reportedUserId: "" }));
                                }}
                                required={categoryTarget === "user"}
                                aria-invalid={Boolean(fieldErrors.reportedUserId) || undefined}
                                aria-describedby={fieldErrors.reportedUserId ? "report-user-id-error" : undefined}
                            />
                            {fieldErrors.reportedUserId && <p id="report-user-id-error" className="field-error" role="alert">{fieldErrors.reportedUserId}</p>}
                        </label>
                    )}
                    {(categoryTarget === "transaction" || (categoryTarget === "optional" && borrowRequestId)) && (
                        <label htmlFor="report-borrow-id">
                            <span>Borrow request ID</span>
                            <input
                                id="report-borrow-id"
                                type="number"
                                min="1"
                                value={borrowRequestId}
                                onChange={(event) => {
                                    setBorrowRequestId(event.target.value);
                                    if (fieldErrors.borrowRequestId) setFieldErrors((prev) => ({ ...prev, borrowRequestId: "" }));
                                }}
                                required={categoryTarget === "transaction"}
                                aria-invalid={Boolean(fieldErrors.borrowRequestId) || undefined}
                                aria-describedby={fieldErrors.borrowRequestId ? "report-borrow-id-error" : undefined}
                            />
                            {fieldErrors.borrowRequestId && <p id="report-borrow-id-error" className="field-error" role="alert">{fieldErrors.borrowRequestId}</p>}
                        </label>
                    )}
                    <label htmlFor="report-description">
                        <span>Describe the issue</span>
                        <textarea
                            id="report-description"
                            rows="6"
                            maxLength="1000"
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value);
                                if (fieldErrors.description) setFieldErrors((prev) => ({ ...prev, description: "" }));
                            }}
                            placeholder="Include relevant details to help us review your report."
                            required
                            aria-invalid={Boolean(fieldErrors.description) || undefined}
                            aria-describedby={fieldErrors.description ? "report-description-error" : undefined}
                        />
                        {fieldErrors.description && <p id="report-description-error" className="field-error" role="alert">{fieldErrors.description}</p>}
                    </label>
                    <label>
                        <span>Evidence images (optional, up to 5)</span>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={(event) => updateFiles(event.target.files)}
                        />
                    </label>
                    {previews.length > 0 && (
                        <div className="report-evidence-gallery">
                            {previews.map((url, index) => (
                                <div className="report-preview" key={`${files[index].name}-${index}`}>
                                    <img src={url} alt={`Evidence preview ${index + 1}`} />
                                    <button
                                        type="button"
                                        aria-label={`Remove evidence image ${index + 1}`}
                                        onClick={() => removeFile(index)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="report-actions">
                        <Link className="report-secondary" to="/resources">Cancel</Link>
                        <button className="report-primary" type="submit" disabled={busy}>
                            {busy ? "Submitting…" : "Submit report"}
                        </button>
                    </div>
                </form>
            </div>
        </ReportShell>
    );
}

export function MyReportsPage() {
    const location = useLocation();
    const [page, setPage] = useState(1);
    const [reports, setReports] = useState({ count: 0, results: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice] = useState(location.state?.notice || "");

    useEffect(() => {
        let current = true;
        api.get("/api/reports/", { params: { page } })
            .then(({ data }) => {
                if (current) setReports(data);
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
    }, [page]);

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setPage(nextPage);
    }

    const pageCount = Math.max(1, Math.ceil(reports.count / 12));
    return (
        <ReportShell>
            <div className="report-content">
                <header className="report-heading">
                    <p className="report-eyebrow">Your submissions</p>
                    <h1>My reports</h1>
                    <p>Track report progress and read any response from the community team.</p>
                    <Link className="report-primary inline" to="/submit-report">Submit a report</Link>
                </header>
                {notice && <p className="report-message success" role="status">{notice}</p>}
                {error && <p className="report-message error" role="alert">{error}</p>}
                {loading ? (
                    <LoadingState label="Loading your reports…" />
                ) : !reports.results.length ? (
                    <section className="report-empty">
                        <strong>You have not submitted any reports</strong>
                        <p>Your reports and administrator responses will appear here.</p>
                    </section>
                ) : (
                    <div className="report-list">
                        {reports.results.map((report) => (
                            <article className="report-card" key={report.id}>
                                <div className="report-card-heading">
                                    <div>
                                        <p className="report-eyebrow">{report.category.replaceAll("_", " ")}</p>
                                        <h2>Report details</h2>
                                    </div>
                                    <span className={`report-status status-${report.status}`}>
                                        {STATUS_LABELS[report.status] || report.status}
                                    </span>
                                </div>
                                <time dateTime={report.created_at}>{new Date(report.created_at).toLocaleString()}</time>
                                {report.resource && <p>Resource: <Link to={`/resources/${report.resource.id}`}>{report.resource.title}</Link></p>}
                                {report.reported_user && <p>Reported account: {report.reported_user.name}</p>}
                                {report.borrow_request && <p>Borrowing: {report.borrow_request.resource_title}</p>}
                                <p className="report-description">{report.description}</p>
                                {report.admin_response && <p className="report-response"><strong>Admin response:</strong> {report.admin_response}</p>}
                                <EvidenceGallery evidence={report.evidence} />
                            </article>
                        ))}
                    </div>
                )}
                {pageCount > 1 && (
                    <nav className="report-pagination" aria-label="Report pages">
                        <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
                        <span>Page {page} of {pageCount}</span>
                        <button type="button" disabled={page >= pageCount} onClick={() => changePage(page + 1)}>Next</button>
                    </nav>
                )}
            </div>
        </ReportShell>
    );
}

export { EvidenceGallery };
