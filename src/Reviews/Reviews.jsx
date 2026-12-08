import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import { LoadingState } from "../UI/Feedback.jsx";
import "./Reviews.css";

function formatReviewDate(value) {
    return new Date(value).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function RatingStars({ rating, interactive = false, onChange }) {
    if (!interactive) {
        const rounded = Math.round(Number(rating) || 0);
        return (
            <span className="review-stars" role="img" aria-label={`${rating || 0} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                        key={value}
                        size={16}
                        fill={value <= rounded ? "currentColor" : "none"}
                        aria-hidden="true"
                    />
                ))}
            </span>
        );
    }

    function handleStarKeyDown(event, value) {
        let next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            next = value < 5 ? value + 1 : 1;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            next = value > 1 ? value - 1 : 5;
        }
        if (next !== null) {
            event.preventDefault();
            onChange(next);
            const buttons = event.currentTarget.parentElement?.querySelectorAll("button");
            buttons?.[next - 1]?.focus();
        }
    }

    return (
        <div className="review-star-picker" role="group" aria-label="Choose a rating">
            {[1, 2, 3, 4, 5].map((value) => (
                <button
                    key={value}
                    className={value <= rating ? "selected" : ""}
                    type="button"
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                    aria-pressed={rating === value}
                    onClick={() => onChange(value)}
                    onKeyDown={(event) => handleStarKeyDown(event, value)}
                >
                    <Star size={23} fill={value <= rating ? "currentColor" : "none"} aria-hidden="true" />
                </button>
            ))}
        </div>
    );
}

function ReviewReportForm({ reviewId, onCancel, onReported }) {
    const [reason, setReason] = useState("");
    const [details, setDetails] = useState("");
    const [reasonError, setReasonError] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submitReport(event) {
        event.preventDefault();
        setError("");
        if (!reason.trim()) {
            setReasonError("Enter a reason for reporting this review.");
            document.getElementById(`review-report-reason-${reviewId}`)?.focus();
            return;
        }
        setReasonError("");
        setBusy(true);
        try {
            await api.post(`/api/user-reviews/${reviewId}/reports/`, { reason: reason.trim(), details });
            onReported();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="review-report-form" onSubmit={submitReport} noValidate>
            {error && <p className="review-error" role="alert">{error}</p>}
            <label htmlFor={`review-report-reason-${reviewId}`}>
                Reason
                <input
                    id={`review-report-reason-${reviewId}`}
                    value={reason}
                    onChange={(event) => {
                        setReason(event.target.value);
                        if (reasonError) setReasonError("");
                    }}
                    maxLength={160}
                    required
                    aria-invalid={Boolean(reasonError) || undefined}
                    aria-describedby={reasonError ? `review-report-reason-error-${reviewId}` : undefined}
                />
                {reasonError && <p id={`review-report-reason-error-${reviewId}`} className="field-error" role="alert">{reasonError}</p>}
            </label>
            <label>
                Details <span>(optional)</span>
                <textarea
                    rows="2"
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    maxLength={1000}
                />
            </label>
            <div className="review-form-actions">
                <button className="review-submit" type="submit" disabled={busy}>
                    {busy ? "Sending…" : "Submit report"}
                </button>
                <button className="review-cancel" type="button" onClick={onCancel} disabled={busy}>
                    Cancel
                </button>
            </div>
        </form>
    );
}

export function ReviewList({ reviews, allowReports = true }) {
    const [reportingId, setReportingId] = useState(null);
    const [reportedIds, setReportedIds] = useState([]);

    if (!reviews?.length) {
        return <p className="review-empty">No reviews yet.</p>;
    }

    return (
        <ul className="review-list">
            {reviews.map((review) => (
                <li key={review.id}>
                    <article className="review-card">
                        <div className="review-card-heading">
                            <Link to={`/profiles/${review.reviewer_id}`} className="review-author">
                                {review.reviewer_name}
                            </Link>
                            <time dateTime={review.created_at}>{formatReviewDate(review.created_at)}</time>
                        </div>
                        <RatingStars rating={review.rating} />
                        <p className="review-comment">{review.comment || "No written feedback."}</p>
                        {allowReports && localStorage.getItem("accessToken") && (
                            reportedIds.includes(review.id) ? (
                                <span className="review-report-success" role="status">Report submitted</span>
                            ) : reportingId === review.id ? (
                                <ReviewReportForm
                                    reviewId={review.id}
                                    onCancel={() => setReportingId(null)}
                                    onReported={() => {
                                        setReportedIds((current) => [...current, review.id]);
                                        setReportingId(null);
                                    }}
                                />
                            ) : (
                                <button
                                    className="review-report-button"
                                    type="button"
                                    aria-label={`Report review by ${review.reviewer_name}`}
                                    onClick={() => setReportingId(review.id)}
                                >
                                    Report review
                                </button>
                            )
                        )}
                    </article>
                </li>
            ))}
        </ul>
    );
}

export function ProfileReviewsSection({ userId, compact = false }) {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        api.get(`/api/profiles/${userId}/reviews/`)
            .then(({ data }) => {
                if (current) {
                    setProfile(data);
                    setError("");
                }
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
    }, [userId]);

    return (
        <section className={`profile-reviews${compact ? " compact" : ""}`}>
            {loading ? (
                <LoadingState label="Loading reviews…" />
            ) : error ? (
                <p className="review-error" role="alert">{error}</p>
            ) : profile ? (
                <>
                    <header className="profile-reviews-heading">
                        <div>
                            <p className="review-eyebrow">Community feedback</p>
                            <h2>{compact ? "Lender reviews" : `Reviews for ${profile.user.name}`}</h2>
                        </div>
                        <div className="rating-summary">
                            <RatingStars rating={profile.average_rating} />
                            <strong>{profile.average_rating ?? "—"}</strong>
                            <span>{profile.review_count} review{profile.review_count === 1 ? "" : "s"}</span>
                        </div>
                    </header>
                    <ReviewList reviews={profile.reviews} />
                    {compact && (
                        <Link className="review-profile-link" to={`/profiles/${profile.user.id}`}>
                            View profile and all recent reviews
                        </Link>
                    )}
                </>
            ) : null}
        </section>
    );
}

export function BorrowRequestReviewPanel({ requestId }) {
    const [data, setData] = useState(null);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let current = true;
        api.get(`/api/borrow-requests/${requestId}/reviews/`)
            .then(({ data: response }) => {
                if (current) {
                    setData(response);
                    setError("");
                }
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
    }, [requestId]);

    async function submitReview(event) {
        event.preventDefault();
        if (!rating) {
            setError("Choose a rating from 1 to 5 stars.");
            return;
        }
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await api.post(`/api/borrow-requests/${requestId}/reviews/`, { rating, comment });
            const { data: response } = await api.get(`/api/borrow-requests/${requestId}/reviews/`);
            setData(response);
            setRating(0);
            setComment("");
            setNotice("Your review was submitted.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="borrow-review-panel">
            <header>
                <p className="review-eyebrow">Completed borrowing</p>
                <h2>Reviews</h2>
                <p>Share feedback about {data?.reviewee_name || "the other member"}.</p>
            </header>
            {loading ? (
                <LoadingState label="Loading reviews…" />
            ) : error && !data ? (
                <p className="review-error" role="alert">{error}</p>
            ) : (
                <>
                    {error && <p className="review-error" role="alert">{error}</p>}
                    {notice && <p className="review-success" role="status">{notice}</p>}
                    {data?.can_review ? (
                        <form className="user-review-form" onSubmit={submitReview}>
                            <fieldset>
                                <legend>Your rating</legend>
                                <RatingStars rating={rating} interactive onChange={setRating} />
                            </fieldset>
                            <label>
                                Written feedback <span>(optional)</span>
                                <textarea
                                    value={comment}
                                    onChange={(event) => setComment(event.target.value)}
                                    maxLength={2000}
                                    rows="4"
                                    placeholder="Share a helpful, respectful note."
                                />
                            </label>
                            <button className="review-submit" type="submit" disabled={busy}>
                                {busy ? "Submitting…" : "Submit review"}
                            </button>
                        </form>
                    ) : data?.has_reviewed ? (
                        <p className="review-success">You’ve already reviewed this borrowing.</p>
                    ) : null}
                    <ReviewList reviews={data?.results || []} />
                </>
            )}
        </section>
    );
}

export function ResourceReviewsSection({ resourceId, isOwner = false }) {
    const [result, setResult] = useState({ key: "", data: null, error: "" });
    const [pageState, setPageState] = useState({ resourceId, page: 1 });
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [busy, setBusy] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [notice, setNotice] = useState("");
    const [refresh, setRefresh] = useState(0);
    const page = pageState.resourceId === resourceId ? pageState.page : 1;
    const requestKey = `${resourceId}:${page}:${refresh}`;
    const loading = result.key !== requestKey;
    const data = result.key === requestKey ? result.data : null;
    const loadError = result.key === requestKey ? result.error : "";

    const loadReviews = useCallback(async () => {
        try {
            const { data: response } = await api.get(`/api/resources/${resourceId}/reviews/`, {
                params: { page },
            });
            setResult({ key: requestKey, data: response, error: "" });
        } catch (requestError) {
            setResult({ key: requestKey, data: null, error: getErrorMessage(requestError) });
        }
    }, [resourceId, page, requestKey]);

    useEffect(() => {
        void Promise.resolve().then(loadReviews);
    }, [loadReviews]);

    async function submitReview(event) {
        event.preventDefault();
        if (!rating) {
            setSubmitError("Choose a rating from 1 to 5 stars.");
            return;
        }
        setBusy(true);
        setSubmitError("");
        setNotice("");
        try {
            await api.post(`/api/resources/${resourceId}/reviews/`, { rating, comment });
            setRating(0);
            setComment("");
            setNotice("Your resource review was submitted.");
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setSubmitError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    const error = submitError || loadError;
    const pages = Math.max(1, Math.ceil((data?.count || 0) / 12));
    return (
        <section className="profile-reviews compact" aria-label="Resource reviews">
            {loading ? (
                <LoadingState label="Loading resource reviews…" />
            ) : error && !data ? (
                <p className="review-error" role="alert">{error}</p>
            ) : data ? (
                <>
                    <header className="profile-reviews-heading">
                        <div>
                            <p className="review-eyebrow">Item feedback</p>
                            <h2>Resource reviews</h2>
                        </div>
                        <div className="rating-summary">
                            <RatingStars rating={data.average_rating} />
                            <strong>{data.average_rating ?? "—"}</strong>
                            <span>{data.count} review{data.count === 1 ? "" : "s"}</span>
                        </div>
                    </header>
                    {error && <p className="review-error" role="alert">{error}</p>}
                    {notice && <p className="review-success" role="status">{notice}</p>}
                    {!isOwner && data.can_review && (
                        <form className="user-review-form" onSubmit={submitReview}>
                            <fieldset>
                                <legend>Rate this resource</legend>
                                <RatingStars rating={rating} interactive onChange={setRating} />
                            </fieldset>
                            <label>
                                Written feedback <span>(optional)</span>
                                <textarea
                                    value={comment}
                                    onChange={(event) => setComment(event.target.value)}
                                    maxLength={2000}
                                    rows="3"
                                    placeholder="Share how this item worked for your borrowing."
                                />
                            </label>
                            <button className="review-submit" type="submit" disabled={busy}>
                                {busy ? "Submitting…" : "Submit resource review"}
                            </button>
                        </form>
                    )}
                    {!isOwner && data.has_reviewed && (
                        <p className="review-success">You have already reviewed this resource.</p>
                    )}
                    <ReviewList reviews={data.results || []} allowReports={false} />
                    {pages > 1 && (
                        <nav className="admin-review-pagination" aria-label="Resource review pages">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPageState({ resourceId, page: Math.max(1, page - 1) })}
                            >
                                Previous
                            </button>
                            <span>Page {page} of {pages}</span>
                            <button
                                type="button"
                                disabled={page >= pages}
                                onClick={() => setPageState({ resourceId, page: page + 1 })}
                            >
                                Next
                            </button>
                        </nav>
                    )}
                </>
            ) : null}
        </section>
    );
}

export function UserProfilePage() {
    const { id } = useParams();
    return (
        <div className="user-profile-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="user-profile-topbar">
                <Link to="/" className="resource-brand" aria-label="Lendora home">
                    <span className="resource-brand-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <Link className="review-profile-link" to="/resources">Browse resources</Link>
            </header>
            <main id="main-content" tabIndex={-1}>
                <ProfileReviewsSection userId={id} />
            </main>
        </div>
    );
}
