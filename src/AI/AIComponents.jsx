import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import api, { API_URL } from "../auth/api.js";

function getErrorMessage(error) {
    const data = error.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    if (data && typeof data === "object") {
        const firstError = Object.values(data).flat(Infinity).find((value) => typeof value === "string");
        if (firstError) return firstError;
    }
    return error.message || "Something went wrong. Please try again.";
}

export function AIDescriptionGenerator({ title, categoryId, condition, onApply }) {
    const [details, setDetails] = useState("");
    const [draft, setDraft] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function generate() {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const { data } = await api.post("/api/ai/generate-description/", {
                title,
                category_id: categoryId,
                condition,
                details,
            });
            setDraft(data.description);
            setMessage(data.message);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    const needsTitleOrCategory = !title.trim() || !categoryId;

    return (
        <section className="ai-resource-panel" aria-label="AI description helper">
            <label className="resource-field">
                <span>Basic item details for the draft (optional)</span>
                <textarea
                    rows="2"
                    maxLength="1000"
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    placeholder="Only include accurate details you want mentioned."
                />
            </label>
            <button
                className="resource-button secondary"
                type="button"
                onClick={generate}
                disabled={busy || needsTitleOrCategory}
                aria-describedby={needsTitleOrCategory ? "ai-desc-requirement" : undefined}
            >
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Creating draft..." : "Suggest a description"}
            </button>
            {needsTitleOrCategory && (
                <p id="ai-desc-requirement" className="resource-filter-hint">
                    Enter a resource title and choose a category first to generate a description draft.
                </p>
            )}
            {message && <p className="resource-filter-hint" role="status">{message}</p>}
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            {draft && (
                <div className="ai-resource-draft">
                    <label className="resource-field">
                        <span>Editable draft</span>
                        <textarea
                            rows="4"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            maxLength="2000"
                        />
                    </label>
                    <button className="resource-button primary" type="button" onClick={() => onApply(draft)}>
                        Use this draft
                    </button>
                </div>
            )}
        </section>
    );
}

export function AIImageSuggestions({ image, onApply }) {
    const [suggestions, setSuggestions] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function analyze() {
        if (!image) return;
        const payload = new FormData();
        payload.append("image", image);
        setBusy(true);
        setError("");
        try {
            const { data } = await api.post("/api/ai/analyze-image/", payload);
            setSuggestions(data);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="ai-resource-panel" aria-label="AI image suggestions">
            <div>
                <h3>Image suggestions</h3>
                <p>Optional: ask AI to suggest an item name, category, and tags from your first photo. Review everything before applying.</p>
                <p className="resource-filter-hint">If Gemini is configured, the selected image is sent to that provider for analysis.</p>
            </div>
            <button className="resource-button secondary" type="button" onClick={analyze} disabled={!image || busy}>
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Analyzing photo..." : "Suggest from first photo"}
            </button>
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            {suggestions && (
                <div className="ai-resource-draft" aria-live="polite">
                    <p className="resource-filter-hint">{suggestions.message}</p>
                    {suggestions.title && <p><strong>Suggested item:</strong> {suggestions.title}</p>}
                    {suggestions.category_suggestion && <p><strong>Suggested category:</strong> {suggestions.category_suggestion}</p>}
                    {suggestions.tags?.length > 0 && <p><strong>Suggested tags:</strong> {suggestions.tags.join(", ")}</p>}
                    {(suggestions.title || suggestions.tags?.length > 0) && (
                        <button className="resource-button primary" type="button" onClick={() => onApply(suggestions)}>
                            Apply selected suggestions
                        </button>
                    )}
                </div>
            )}
        </section>
    );
}

export function AIBorrowingAssistant() {
    const [prompt, setPrompt] = useState("");
    const [fieldError, setFieldError] = useState("");
    const [response, setResponse] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function ask(event) {
        event.preventDefault();
        if (prompt.trim().length < 3) {
            setFieldError("Enter at least 3 characters describing what you need.");
            document.getElementById("ai-borrowing-prompt")?.focus();
            return;
        }
        setFieldError("");
        setBusy(true);
        setError("");
        setResponse(null);
        try {
            const { data } = await api.post("/api/ai/assistant/", { prompt: prompt.trim() });
            setResponse(data);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="ai-discovery-panel">
            <div className="ai-panel-heading">
                <div>
                    <p className="resource-eyebrow">AI borrowing assistant</p>
                    <h2>Describe what you need</h2>
                    <p>We search real available listings; the assistant cannot create or assume inventory.</p>
                </div>
                <Sparkles size={23} aria-hidden="true" />
            </div>
            <form className="ai-assistant-form" onSubmit={ask} noValidate>
                <div className="ai-assistant-input-wrap">
                    <label className="sr-only" htmlFor="ai-borrowing-prompt">What are you looking to borrow?</label>
                    <input
                        id="ai-borrowing-prompt"
                        value={prompt}
                        onChange={(event) => {
                            setPrompt(event.target.value);
                            if (fieldError) setFieldError("");
                        }}
                        minLength="3"
                        maxLength="1000"
                        placeholder="e.g. I need a laptop for learning Python for three days"
                        aria-invalid={Boolean(fieldError) || undefined}
                        aria-describedby={fieldError ? "ai-borrowing-error" : undefined}
                        required
                    />
                    {fieldError && <p id="ai-borrowing-error" className="field-error" role="alert">{fieldError}</p>}
                </div>
                <button className="resource-button primary" type="submit" disabled={busy}>
                    {busy ? "Searching..." : "Find resources"}
                </button>
            </form>
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            {response && (
                <div className="ai-assistant-results" aria-live="polite">
                    <p role="status">{response.message}</p>
                    {response.criteria.duration_days && (
                        <p className="resource-filter-hint">Requested duration: {response.criteria.duration_days} days</p>
                    )}
                    {response.results.map((resource) => (
                        <Link className="ai-result-link" to={`/resources/${resource.id}`} key={resource.id}>
                            {resource.images?.[0]?.image && (
                                <img
                                    src={resource.images[0].image.startsWith("http")
                                        ? resource.images[0].image
                                        : `${API_URL}${resource.images[0].image}`}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                />
                            )}
                            <span>
                                <strong>{resource.title}</strong>
                                <small>{resource.category?.name} · {resource.location}</small>
                            </span>
                            <span className="resource-status status-available">Available</span>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    );
}

export function AIRecommendations({ categoryId, origin }) {
    const [results, setResults] = useState([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function loadRecommendations() {
        setBusy(true);
        setError("");
        try {
            const params = {};
            if (categoryId) params.categories = categoryId;
            if (origin) {
                params.latitude = origin.latitude;
                params.longitude = origin.longitude;
            }
            const { data } = await api.get("/api/ai/recommendations/", { params });
            setResults(data.results);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="ai-recommendations">
            <div>
                <h2>Recommended resources</h2>
                <p>Suggestions use available listings, your selected category, and saved location when present.</p>
            </div>
            <button
                className="resource-button secondary"
                type="button"
                onClick={loadRecommendations}
                disabled={busy}
            >
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Finding recommendations..." : "Show recommendations"}
            </button>
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            {results.map((resource) => (
                <Link className="ai-result-link" to={`/resources/${resource.id}`} key={resource.id}>
                    <span>
                        <strong>{resource.title}</strong>
                        <small>{resource.category?.name} · {resource.location}</small>
                    </span>
                    <span className="resource-status status-available">Available</span>
                </Link>
            ))}
        </section>
    );
}
