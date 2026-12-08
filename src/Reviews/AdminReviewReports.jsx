import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import { EmptyState, StatusPill } from "../Portal/DashboardLayout.jsx";
import { LoadingState } from "../UI/Feedback.jsx";
import { useConfirmDialog } from "../UI/useConfirmDialog.jsx";
import "./Reviews.css";

const REVIEW_REPORT_STATUSES = [
    { value: "", label: "All report states" },
    { value: "open", label: "Open" },
    { value: "reviewed", label: "Reviewed" },
    { value: "resolved", label: "Resolved" },
];

export default function AdminReviewReports() {
    const { confirm, dialog } = useConfirmDialog();
    const [reports, setReports] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");

    const loadReports = useCallback(async () => {
        try {
            const { data } = await api.get("/api/admin/review-reports/", {
                params: { page, status: statusFilter || undefined },
            });
            if (!data.results.length && page > 1) {
                setPage((current) => current - 1);
                return;
            }
            setReports(data.results || []);
            setTotalCount(data.count || 0);
            setPages(Math.max(1, Math.ceil((data.count || 0) / 12)));
            setError("");
        } catch (requestError) {
            setError(getErrorMessage(requestError, "Review reports could not be loaded."));
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    useEffect(() => {
        void Promise.resolve().then(loadReports);
    }, [loadReports]);

    async function updateReport(report, status) {
        setBusyId(report.id);
        setError("");
        try {
            await api.patch(`/api/admin/review-reports/${report.id}/`, { status });
            await loadReports();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    async function moderateReview(report) {
        const review = report.review;
        setBusyId(report.id);
        setError("");
        try {
            await api.patch(`/api/admin/user-reviews/${review.id}/`, {
                is_visible: !report.review_is_visible,
                moderation_note: report.review_is_visible
                    ? "Hidden after review report."
                    : "",
            });
            await loadReports();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    async function removeReview(report) {
        if (!(await confirm({
            title: "Remove this review?",
            message: "Permanently remove this review? This cannot be undone.",
            confirmLabel: "Remove review",
            danger: true,
        }))) return;
        setBusyId(report.id);
        setError("");
        try {
            await api.delete(`/api/admin/user-reviews/${report.review.id}/`);
            await loadReports();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusyId(null);
        }
    }

    if (loading) return <LoadingState label="Loading reported reviews…" />;

    return (
        <>
        <div className="admin-filter-form panel">
            <label>
                <span>Report status</span>
                <select
                    value={statusFilter}
                    onChange={(event) => {
                        setStatusFilter(event.target.value);
                        setPage(1);
                    }}
                >
                    {REVIEW_REPORT_STATUSES.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
            </label>
        </div>
        <section className="panel admin-review-reports">
            <div className="panel-heading">
                <h2>Reported member reviews</h2>
                <span>{totalCount} report{totalCount === 1 ? "" : "s"}</span>
            </div>
            {error && <p className="review-error" role="alert">{error}</p>}
            {!reports.length ? (
                <EmptyState title="No reported reviews" detail="Member review reports will appear here." />
            ) : (
                <ul className="record-list">
                    {reports.map((report) => (
                        <li key={report.id}>
                            <div className="admin-review-report-content">
                                <div className="review-card-heading">
                                    <strong>{report.reporter_name} reported a review</strong>
                                    <StatusPill status={report.status} />
                                </div>
                                <p>
                                    {report.review.reviewer_name} reviewed {report.review.reviewee_name}
                                    {" · "}{report.review.rating}/5
                                </p>
                                <p className="record-note">{report.reason}</p>
                                {report.details && <p className="record-note">{report.details}</p>}
                                <blockquote className="admin-reported-review">
                                    {report.review.comment || "No written feedback."}
                                </blockquote>
                                <time dateTime={report.created_at}>{new Date(report.created_at).toLocaleString()}</time>
                                <Link
                                    className="review-profile-link"
                                    to={`/profiles/${report.review.reviewee_id}`}
                                    aria-label={`View reviewed profile for ${report.review.reviewee_name}`}
                                >
                                    View reviewed profile
                                </Link>
                            </div>
                            <div className="row-actions admin-review-report-actions">
                                <button
                                    className="secondary-action"
                                    type="button"
                                    disabled={busyId === report.id}
                                    aria-label={`${report.review_is_visible ? "Hide" : "Restore"} review by ${report.review.reviewer_name}`}
                                    onClick={() => moderateReview(report)}
                                >
                                    {report.review_is_visible ? "Hide review" : "Restore review"}
                                </button>
                                <button
                                    className="danger-action"
                                    type="button"
                                    disabled={busyId === report.id}
                                    aria-label={`Remove review by ${report.review.reviewer_name}`}
                                    onClick={() => removeReview(report)}
                                >
                                    Remove review
                                </button>
                                {report.status !== "resolved" && (
                                    <button
                                        className="primary-action"
                                        type="button"
                                        disabled={busyId === report.id}
                                        aria-label={`Resolve report against ${report.review.reviewer_name}'s review`}
                                        onClick={() => updateReport(report, "resolved")}
                                    >
                                        Resolve report
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {pages > 1 && (
                <nav className="admin-review-pagination" aria-label="Review report pages">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                        Previous
                    </button>
                    <span>Page {page} of {pages}</span>
                    <button
                        type="button"
                        disabled={page >= pages}
                        onClick={() => setPage((current) => current + 1)}
                    >
                        Next
                    </button>
                </nav>
            )}
        </section>
        {dialog}
        </>
    );
}
