import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ImagePlus, PackagePlus, Search, Trash2 } from "lucide-react";
import api, { API_URL } from "../auth/api.js";
import "./Resources.css";

const EMPTY_PAGE = { count: 0, results: [] };
const CONDITION_LABELS = {
    new: "New",
    like_new: "Like New",
    good: "Good",
    fair: "Fair",
};
const AVAILABILITY_LABELS = {
    available: "Available",
    unavailable: "Unavailable",
    pending: "Pending",
    borrowed: "Borrowed",
};
const DASHBOARD_PATHS = {
    lender: "/lender-portal",
    borrower: "/borrower-portal",
    admin: "/admin-portal",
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

function useCategories(refresh = 0) {
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        api.get("/api/categories/")
            .then(({ data }) => {
                if (active) {
                    setCategories(data);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            });
        return () => {
            active = false;
        };
    }, [refresh]);

    return { categories, error };
}

function ResourceShell({ title, eyebrow, description, children, action }) {
    const dashboard = DASHBOARD_PATHS[role] || "/";
    return (
        <main className="resource-page">
            <header className="resource-topbar">
                <Link to="/" className="resource-brand">
                    <span className="resource-brand-mark">L</span>
                    Lendora
                </Link>
                <nav aria-label="Resource navigation">
                    <Link to="/resources">Browse resources</Link>
                    {localStorage.getItem("accessToken") && <Link to="/my-resources">My resources</Link>}
                    {role === "admin" && <Link to="/manage-categories">Categories</Link>}
                    <Link className="resource-back-link" to={dashboard}>
                        <ArrowLeft size={16} aria-hidden="true" />
                        Dashboard
                    </Link>
                </nav>
            </header>
            <div className="resource-content">
                <div className="resource-page-heading">
                    <div>
                        <p className="resource-eyebrow">{eyebrow}</p>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                    {action}
                </div>
                {children}
            </div>
        </main>
    );
}

function ResourceImage({ image, title, className = "" }) {
    if (!image) {
        return (
            <div className={`resource-image-placeholder ${className}`} aria-label="No resource image">
                <PackagePlus size={32} aria-hidden="true" />
                <span>Community share</span>
            </div>
        );
    }
    const src = image.startsWith("http") ? image : `${API_URL}${image}`;
    return <img className={`resource-image ${className}`} src={src} alt={title} />;
}

function ResourceCard({ resource, manage = false, onDelete, onAvailability }) {
    const image = resource.images?.[0]?.image;
    return (
        <article className="resource-tile">
            <Link className="resource-tile-image" to={`/resources/${resource.id}`}>
                <ResourceImage image={image} title={resource.title} />
                <span className={`resource-status status-${resource.availability_status}`}>
                    {AVAILABILITY_LABELS[resource.availability_status] || resource.availability_status}
                </span>
            </Link>
            <div className="resource-tile-content">
                <p className="resource-tile-category">{resource.category?.name || "Uncategorized"}</p>
                <Link className="resource-tile-title" to={`/resources/${resource.id}`}>
                    {resource.title}
                </Link>
                <p className="resource-tile-description">{resource.description}</p>
                <div className="resource-tile-meta">
                    <span>{CONDITION_LABELS[resource.condition] || resource.condition}</span>
                    <span>{resource.location}</span>
                </div>
                <p className="resource-added">
                    Added {new Date(resource.created_at).toLocaleDateString()}
                </p>
                {manage && (
                    <div className="resource-card-actions">
                        <Link className="resource-button secondary" to={`/resources/${resource.id}/edit`}>Edit</Link>
                        <label className="resource-status-control">
                            <span className="sr-only">Availability</span>
                            <select
                                aria-label={`Availability for ${resource.title}`}
                                value={resource.availability_status}
                                onChange={(event) => onAvailability(resource.id, event.target.value)}
                            >
                                {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </label>
                        <button
                            className="resource-icon-button danger"
                            type="button"
                            onClick={() => onDelete(resource)}
                            aria-label={`Delete ${resource.title}`}
                        >
                            <Trash2 size={17} aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}

function Pagination({ page, pages, onChange }) {
    if (pages <= 1) return null;
    return (
        <nav className="resource-pagination" aria-label="Resource pages">
            <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                <ArrowLeft size={16} aria-hidden="true" /> Previous
            </button>
            <span>Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>
                Next <ArrowRight size={16} aria-hidden="true" />
            </button>
        </nav>
    );
}

export function ResourceBrowser() {
    const { categories, error: categoryError } = useCategories();
    const [resources, setResources] = useState(EMPTY_PAGE);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [condition, setCondition] = useState("");
    const [availability, setAvailability] = useState("available");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const params = { page };
        if (query) params.search = query;
        if (category) params.category = category;
        if (condition) params.condition = condition;
        if (availability) params.availability = availability;
        api.get("/api/resources/", { params })
            .then(({ data }) => {
                if (active) {
                    setResources(data);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [query, category, condition, availability, page]);

    function applySearch(event) {
        event.preventDefault();
        setLoading(true);
        setPage(1);
        setQuery(search.trim());
    }

    const pages = Math.ceil(resources.count / 12);
    return (
        <ResourceShell
            eyebrow="Share more, waste less"
            title="Find a resource nearby"
            description="Explore useful items your community is making available to borrow."
            action={localStorage.getItem("accessToken") && (
                <Link className="resource-button primary" to="/resources/new">
                    <PackagePlus size={17} aria-hidden="true" /> Add a resource
                </Link>
            )}
        >
            <form className="resource-filters" onSubmit={applySearch}>
                <label className="resource-search">
                    <Search size={18} aria-hidden="true" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search resources..."
                        aria-label="Search resources"
                    />
                    <button className="resource-button primary" type="submit">Search</button>
                </label>
                <label>
                    <span>Category</span>
                    <select value={category} onChange={(event) => { setLoading(true); setCategory(event.target.value); setPage(1); }}>
                        <option value="">All categories</option>
                        {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <label>
                    <span>Condition</span>
                    <select value={condition} onChange={(event) => { setLoading(true); setCondition(event.target.value); setPage(1); }}>
                        <option value="">Any condition</option>
                        {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>Availability</span>
                    <select value={availability} onChange={(event) => { setLoading(true); setAvailability(event.target.value); setPage(1); }}>
                        <option value="">Any availability</option>
                        {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </label>
            </form>

            {categoryError && <p className="resource-notice error" role="alert">{categoryError}</p>}
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            {loading ? (
                <p className="resource-loading" role="status">Loading resources...</p>
            ) : resources.results.length === 0 ? (
                <div className="resource-empty">
                    <PackagePlus size={30} aria-hidden="true" />
                    <h2>No resources found</h2>
                    <p>Try changing your filters, or check back as your community shares more.</p>
                </div>
            ) : (
                <>
                    <div className="resource-grid">
                        {resources.results.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}
                    </div>
                    <Pagination page={page} pages={pages} onChange={(nextPage) => { setLoading(true); setPage(nextPage); }} />
                </>
            )}
        </ResourceShell>
    );
}

export function MyResources() {
    return <ResourceManager />;
}

export function AdminResources() {
    return <ResourceManager admin />;
}

function ResourceManager({ admin = false }) {
    const location = useLocation();
    const { categories, error: categoryError } = useCategories();
    const [resources, setResources] = useState(EMPTY_PAGE);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [availability, setAvailability] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let active = true;
        const params = { page };
        if (query) params.search = query;
        if (category) params.category = category;
        if (availability) params.availability = availability;
        api.get(admin ? "/api/resources/" : "/api/resources/my-resources/", { params })
            .then(({ data }) => {
                if (active) {
                    setResources(data);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [admin, query, category, availability, page, refresh]);

    async function changeAvailability(id, availability_status) {
        try {
            await api.patch(`/api/resources/${id}/`, { availability_status });
            setLoading(true);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }

    async function deleteResource(resource) {
        if (!window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/api/resources/${resource.id}/`);
            setLoading(true);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }

    function applySearch(event) {
        event.preventDefault();
        setLoading(true);
        setPage(1);
        setQuery(search.trim());
    }

    const pages = Math.ceil(resources.count / 12);
    return (
        <ResourceShell
            eyebrow={admin ? "Platform administration" : "Your sharing shelf"}
            title={admin ? "Manage all resources" : "My resources"}
            description={admin
                ? "Review and update resource listings shared across the community."
                : "Keep your listings current so neighbors know what they can borrow."}
            action={!admin && (
                <Link className="resource-button primary" to="/resources/new">
                    <PackagePlus size={17} aria-hidden="true" /> Add a resource
                </Link>
            )}
        >
            <form className="resource-filters manager-filters" onSubmit={applySearch}>
                <label className="resource-search">
                    <Search size={18} aria-hidden="true" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search your resources..."
                        aria-label="Search your resources"
                    />
                    <button className="resource-button primary" type="submit">Search</button>
                </label>
                <label>
                    <span>Category</span>
                    <select value={category} onChange={(event) => { setLoading(true); setCategory(event.target.value); setPage(1); }}>
                        <option value="">All categories</option>
                        {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <label>
                    <span>Availability</span>
                    <select value={availability} onChange={(event) => { setLoading(true); setAvailability(event.target.value); setPage(1); }}>
                        <option value="">Any availability</option>
                        {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </label>
            </form>
            {(categoryError || error) && (
                <p className="resource-notice error" role="alert">{error || categoryError}</p>
            )}
            {location.state?.notice && (
                <p className="resource-notice success" role="status">{location.state.notice}</p>
            )}
            {loading ? (
                <p className="resource-loading" role="status">Loading resources...</p>
            ) : resources.results.length === 0 ? (
                <div className="resource-empty">
                    <PackagePlus size={30} aria-hidden="true" />
                    <h2>{admin ? "No resource listings yet" : "Your sharing shelf is empty"}</h2>
                    <p>{admin ? "New listings will appear here." : "Add a resource and make it available to your neighbors."}</p>
                    {!admin && <Link className="resource-button primary" to="/resources/new">Add your first resource</Link>}
                </div>
            ) : (
                <>
                    <div className="resource-grid">
                        {resources.results.map((resource) => (
                            <ResourceCard
                                key={resource.id}
                                resource={resource}
                                manage
                                onDelete={deleteResource}
                                onAvailability={changeAvailability}
                            />
                        ))}
                    </div>
                    <Pagination page={page} pages={pages} onChange={(nextPage) => { setLoading(true); setPage(nextPage); }} />
                </>
            )}
        </ResourceShell>
    );
}

const EMPTY_FORM = {
    title: "",
    description: "",
    category_id: "",
    condition: "good",
    location: "",
    availability_status: "available",
    minimum_lending_days: "",
    maximum_lending_days: "",
};

export function ResourceEditor() {
    const { id } = useParams();
    const isEditing = Boolean(id);
    const navigate = useNavigate();
    const { categories, error: categoryError } = useCategories();
    const [form, setForm] = useState(EMPTY_FORM);
    const [resource, setResource] = useState(null);
    const [files, setFiles] = useState([]);
    const [removedImages, setRemovedImages] = useState([]);
    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isEditing) return undefined;
        let active = true;
        api.get(`/api/resources/${id}/`)
            .then(({ data }) => {
                if (!active) return;
                setResource(data);
                setForm({
                    title: data.title,
                    description: data.description,
                    category_id: String(data.category.id),
                    condition: data.condition,
                    location: data.location,
                    availability_status: data.availability_status,
                    minimum_lending_days: data.minimum_lending_days ?? "",
                    maximum_lending_days: data.maximum_lending_days ?? "",
                });
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id, isEditing]);

    const filePreviews = useMemo(
        () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
        [files],
    );

    useEffect(() => () => {
        filePreviews.forEach(({ url }) => URL.revokeObjectURL(url));
    }, [filePreviews]);

    const existingImages = (resource?.images || []).filter((image) => !removedImages.includes(image.id));

    function selectImages(event) {
        const selected = Array.from(event.target.files || []);
        const availableSlots = 8 - existingImages.length - files.length;
        const accepted = selected.filter((file) => (
            ["image/jpeg", "image/png", "image/webp"].includes(file.type)
            && file.size <= 5 * 1024 * 1024
        ));
        if (accepted.length !== selected.length) {
            setError("Choose JPEG, PNG, or WebP images up to 5 MB each.");
        } else if (accepted.length > availableSlots) {
            setError("A resource can have up to 8 images.");
        } else {
            setError("");
            setFiles((current) => [...current, ...accepted]);
        }
        event.target.value = "";
    }

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function submit(event) {
        event.preventDefault();
        setError("");
        setSaving(true);
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => payload.append(key, value));
        files.forEach((file) => payload.append("images", file));
        removedImages.forEach((imageId) => payload.append("remove_image_ids", imageId));

        try {
            if (isEditing) {
                await api.patch(`/api/resources/${id}/`, payload);
            } else {
                await api.post("/api/resources/", payload);
            }
            navigate("/my-resources", { replace: true, state: { notice: isEditing ? "Resource updated." : "Resource created." } });
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <ResourceShell
            eyebrow="Your sharing shelf"
            title={isEditing ? "Edit your resource" : "Add a resource"}
            description="Share a little detail so neighbors can find the right item for their needs."
        >
            {loading ? (
                <p className="resource-loading" role="status">Loading resource details...</p>
            ) : (
                <form className="resource-editor" onSubmit={submit}>
                    {(categoryError || error) && (
                        <p className="resource-notice error" role="alert">{error || categoryError}</p>
                    )}
                    <div className="resource-form-grid">
                        <label className="resource-field full">
                            <span>Resource title</span>
                            <input name="title" value={form.title} onChange={updateField} maxLength="160" required />
                        </label>
                        <label className="resource-field full">
                            <span>Description</span>
                            <textarea name="description" rows="5" value={form.description} onChange={updateField} required />
                        </label>
                        <label className="resource-field">
                            <span>Category</span>
                            <select name="category_id" value={form.category_id} onChange={updateField} required>
                                <option value="">Choose a category</option>
                                {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </select>
                        </label>
                        <label className="resource-field">
                            <span>Condition</span>
                            <select name="condition" value={form.condition} onChange={updateField} required>
                                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </label>
                        <label className="resource-field">
                            <span>Pickup location</span>
                            <input name="location" value={form.location} onChange={updateField} maxLength="180" required />
                        </label>
                        <label className="resource-field">
                            <span>Availability</span>
                            <select name="availability_status" value={form.availability_status} onChange={updateField} required>
                                {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </label>
                        <fieldset className="resource-duration full">
                            <legend>Borrowing duration (optional)</legend>
                            <label className="resource-field">
                                <span>Minimum days</span>
                                <input name="minimum_lending_days" type="number" min="1" value={form.minimum_lending_days} onChange={updateField} />
                            </label>
                            <label className="resource-field">
                                <span>Maximum days</span>
                                <input name="maximum_lending_days" type="number" min="1" value={form.maximum_lending_days} onChange={updateField} />
                            </label>
                        </fieldset>
                    </div>
                    <section className="resource-upload-section">
                        <div>
                            <h2>Resource photos</h2>
                            <p>Upload up to 8 clear JPEG, PNG, or WebP images (5 MB max each).</p>
                        </div>
                        <label className="resource-upload-button">
                            <ImagePlus size={18} aria-hidden="true" />
                            Add photos
                            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectImages} />
                        </label>
                        {(existingImages.length > 0 || filePreviews.length > 0) && (
                            <div className="resource-image-list">
                                {existingImages.map((image) => (
                                    <div className="resource-image-preview" key={`existing-${image.id}`}>
                                        <ResourceImage image={image.image} title="Existing resource" />
                                        <button
                                            type="button"
                                            onClick={() => setRemovedImages((current) => [...current, image.id])}
                                            aria-label="Remove existing image"
                                        >
                                            <Trash2 size={16} aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                                {filePreviews.map(({ file, url }, index) => (
                                    <div className="resource-image-preview" key={`${file.name}-${index}`}>
                                        <img src={url} alt={`Selected ${file.name}`} />
                                        <button
                                            type="button"
                                            onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                                            aria-label={`Remove ${file.name}`}
                                        >
                                            <Trash2 size={16} aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                    <div className="resource-form-actions">
                        <Link className="resource-button secondary" to={isEditing ? "/my-resources" : "/resources"}>Cancel</Link>
                        <button className="resource-button primary" type="submit" disabled={saving || categories.length === 0}>
                            {saving ? "Saving..." : isEditing ? "Save changes" : "Publish resource"}
                        </button>
                    </div>
                </form>
            )}
        </ResourceShell>
    );
}

export function ResourceDetails() {
    const { id } = useParams();
    const [resource, setResource] = useState(null);
    const [activeImage, setActiveImage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        api.get(`/api/resources/${id}/`)
            .then(({ data }) => {
                if (active) setResource(data);
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);

    const images = resource?.images || [];
    const selectedImage = images[activeImage]?.image;
    return (
        <ResourceShell
            eyebrow={resource?.category?.name || "Community resource"}
            title={resource?.title || "Resource details"}
            description="A closer look at a resource shared with the Lendora community."
            action={resource && localStorage.getItem("accessToken") && (
                <Link className="resource-button secondary" to={`/resources/${resource.id}/edit`}>Edit resource</Link>
            )}
        >
            {loading ? (
                <p className="resource-loading" role="status">Loading resource...</p>
            ) : error ? (
                <p className="resource-notice error" role="alert">{error}</p>
            ) : resource && (
                <div className="resource-detail-layout">
                    <section className="resource-gallery">
                        <div className="resource-gallery-main">
                            <ResourceImage image={selectedImage} title={resource.title} />
                        </div>
                        {images.length > 1 && (
                            <div className="resource-gallery-thumbnails" aria-label="Resource photo gallery">
                                {images.map((image, index) => (
                                    <button
                                        key={image.id}
                                        type="button"
                                        className={index === activeImage ? "active" : ""}
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Show photo ${index + 1}`}
                                    >
                                        <ResourceImage image={image.image} title={`${resource.title} ${index + 1}`} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                    <section className="resource-detail-card">
                        <div className="resource-detail-badges">
                            <span className={`resource-status status-${resource.availability_status}`}>
                                {AVAILABILITY_LABELS[resource.availability_status]}
                            </span>
                            <span className="resource-detail-condition">{CONDITION_LABELS[resource.condition]}</span>
                        </div>
                        <h2>About this resource</h2>
                        <p className="resource-detail-description">{resource.description}</p>
                        <dl className="resource-detail-facts">
                            <div><dt>Category</dt><dd>{resource.category?.name}</dd></div>
                            <div><dt>Location</dt><dd>{resource.location}</dd></div>
                            <div><dt>Condition</dt><dd>{CONDITION_LABELS[resource.condition]}</dd></div>
                            <div>
                                <dt>Borrowing duration</dt>
                                <dd>
                                    {resource.minimum_lending_days || resource.maximum_lending_days
                                        ? `${resource.minimum_lending_days || "Any"}–${resource.maximum_lending_days || "Any"} days`
                                        : "Not specified"}
                                </dd>
                            </div>
                            <div><dt>Shared by</dt><dd>{resource.owner?.name || "Lendora member"}</dd></div>
                            <div><dt>Date added</dt><dd>{new Date(resource.created_at).toLocaleDateString()}</dd></div>
                        </dl>
                        <button className="resource-button primary resource-borrow-button" type="button" disabled>
                            Borrow requests coming soon
                        </button>
                        <p className="resource-coming-soon">Borrow requests are not available yet. Check back soon.</p>
                    </section>
                </div>
            )}
        </ResourceShell>
    );
}

export function CategoryManager() {
    const [refresh, setRefresh] = useState(0);
    const { categories, error: categoryError } = useCategories(refresh);
    const [draft, setDraft] = useState({ name: "", description: "", image: null });
    const [editing, setEditing] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [busy, setBusy] = useState(false);
    async function createCategory(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        const payload = new FormData();
        payload.append("name", draft.name);
        payload.append("description", draft.description);
        if (draft.image) payload.append("image", draft.image);
        try {
            await api.post("/api/categories/", payload);
            setDraft({ name: "", description: "", image: null });
            setSuccess("Category created.");
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    async function saveCategory(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        const payload = new FormData();
        payload.append("name", editing.name);
        payload.append("description", editing.description);
        if (editing.image) payload.append("image", editing.image);
        try {
            await api.patch(`/api/categories/${editing.id}/`, payload);
            setEditing(null);
            setSuccess("Category updated.");
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    async function deleteCategory(category) {
        if (!window.confirm(`Delete the "${category.name}" category?`)) return;
        setError("");
        try {
            await api.delete(`/api/categories/${category.id}/`);
            setSuccess("Category deleted.");
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }

    if (localStorage.getItem("userRole") !== "admin") return <Navigate to="/resources" replace />;
    return (
        <ResourceShell
            eyebrow="Platform administration"
            title="Manage categories"
            description="Keep the resource categories organized for your community."
        >
            {(categoryError || error) && <p className="resource-notice error" role="alert">{error || categoryError}</p>}
            {success && <p className="resource-notice success" role="status">{success}</p>}
            <div className="category-manager-grid">
                <form className="resource-editor category-form" onSubmit={createCategory}>
                    <h2>Add category</h2>
                    <label className="resource-field">
                        <span>Name</span>
                        <input required maxLength="100" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
                    </label>
                    <label className="resource-field">
                        <span>Description</span>
                        <textarea rows="4" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
                    </label>
                    <label className="resource-field">
                        <span>Optional image</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setDraft({ ...draft, image: event.target.files?.[0] || null })} />
                    </label>
                    <button className="resource-button primary" type="submit" disabled={busy}>Add category</button>
                </form>
                <section className="category-manager-list">
                    <h2>Current categories</h2>
                    {categories.length === 0 ? (
                        <p className="resource-loading">No categories have been created.</p>
                    ) : categories.map((category) => (
                        <article className="category-row" key={category.id}>
                            {editing?.id === category.id ? (
                                <form className="category-edit-form" onSubmit={saveCategory}>
                                    <label className="resource-field">
                                        <span>Name</span>
                                        <input required maxLength="100" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
                                    </label>
                                    <label className="resource-field">
                                        <span>Description</span>
                                        <textarea rows="3" value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
                                    </label>
                                    <label className="resource-field">
                                        <span>Replace image (optional)</span>
                                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setEditing({ ...editing, image: event.target.files?.[0] || null })} />
                                    </label>
                                    <div className="resource-card-actions">
                                        <button className="resource-button primary" type="submit" disabled={busy}>Save</button>
                                        <button className="resource-button secondary" type="button" onClick={() => setEditing(null)}>Cancel</button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div>
                                        <strong>{category.name}</strong>
                                        <p>{category.description || "No description"}</p>
                                    </div>
                                    <div className="resource-card-actions">
                                        <button
                                            className="resource-button secondary"
                                            type="button"
                                            onClick={() => setEditing({ ...category, image: null })}
                                        >
                                            Edit
                                        </button>
                                        <button className="resource-icon-button danger" type="button" onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name}`}>
                                            <Trash2 size={17} aria-hidden="true" />
                                        </button>
                                    </div>
                                </>
                            )}
                        </article>
                    ))}
                </section>
            </div>
        </ResourceShell>
    );
}

export function RequireResourceAuth({ children, admin = false }) {
    const authenticated = Boolean(localStorage.getItem("accessToken"));
    if (!authenticated) return <Navigate to="/login" replace />;
    if (admin && localStorage.getItem("userRole") !== "admin") return <Navigate to="/resources" replace />;
    return children;
}
