import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Heart,
    ImagePlus,
    List,
    LocateFixed,
    Map as MapIcon,
    MapPin,
    PackagePlus,
    Save,
    Search,
    Trash2,
} from "lucide-react";
import api, { API_URL } from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import {
    AIBorrowingAssistant,
    AIDescriptionGenerator,
    AIImageSuggestions,
    AIRecommendations,
} from "../AI/AIComponents.jsx";
import { BorrowRequestForm } from "../Borrowing/Borrowing.jsx";
import { ProfileReviewsSection, ResourceReviewsSection } from "../Reviews/Reviews.jsx";
import { LoadingState, SkeletonGrid } from "../UI/Feedback.jsx";
import { useConfirmDialog } from "../UI/useConfirmDialog.jsx";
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
const LocationPickerMap = lazy(() => import("./ResourceMaps.jsx").then((module) => ({
    default: module.LocationPickerMap,
})));
const ResourceMap = lazy(() => import("./ResourceMaps.jsx").then((module) => ({
    default: module.ResourceMap,
})));
let discoveryOrigin = null;
if (typeof window !== "undefined") {
    window.addEventListener("lendora:auth-cleared", () => {
        discoveryOrigin = null;
    });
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
    const role = localStorage.getItem("userRole");
    const dashboard = DASHBOARD_PATHS[role] || "/";
    const { pathname } = useLocation();
    return (
        <div className="resource-page">
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="resource-topbar">
                <Link to="/" className="resource-brand" aria-label="Lendora home">
                    <span className="resource-brand-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <nav aria-label="Resource navigation">
                    <Link to="/resources" aria-current={pathname === "/resources" ? "page" : undefined}>Browse resources</Link>
                    <Link to="/community" aria-current={pathname === "/community" ? "page" : undefined}>Community</Link>
                    {localStorage.getItem("accessToken") && (
                        <Link to="/my-resources" aria-current={pathname === "/my-resources" ? "page" : undefined}>My resources</Link>
                    )}
                    {localStorage.getItem("accessToken") && (
                        <Link to="/favorites" aria-current={pathname === "/favorites" ? "page" : undefined}>Favorites</Link>
                    )}
                    {role === "admin" && (
                        <Link to="/manage-categories" aria-current={pathname === "/manage-categories" ? "page" : undefined}>Categories</Link>
                    )}
                    <Link className="resource-back-link" to={dashboard}>
                        <ArrowLeft size={16} aria-hidden="true" />
                        Dashboard
                    </Link>
                </nav>
            </header>
            <main className="resource-content" id="main-content" tabIndex={-1}>
                <div className="resource-page-heading">
                    <div>
                        <p className="resource-eyebrow">{eyebrow}</p>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                    {action}
                </div>
                {children}
            </main>
        </div>
    );
}

function ResourceImage({ image, title, className = "", decorative = false }) {
    if (!image) {
        return (
            <div
                className={`resource-image-placeholder ${className}`}
                aria-hidden={decorative || undefined}
                aria-label={decorative ? undefined : "No resource image"}
            >
                <PackagePlus size={32} aria-hidden="true" />
                <span>Community share</span>
            </div>
        );
    }
    const src = image.startsWith("http") ? image : `${API_URL}${image}`;
    return <img className={`resource-image ${className}`} src={src} alt={decorative ? "" : title} loading="lazy" decoding="async" />;
}

function ResourceCard({
    resource,
    manage = false,
    allowOwnerFavorite = false,
    favoriteBusy = false,
    onDelete,
    onAvailability,
    onToggleFavorite,
}) {
    const image = resource.images?.[0]?.image;
    return (
        <article className="resource-tile">
            <Link className="resource-tile-image" to={`/resources/${resource.id}`} tabIndex={-1} aria-hidden="true">
                <ResourceImage image={image} title="" decorative />
                <span className={`resource-status status-${resource.availability_status}`}>
                    {AVAILABILITY_LABELS[resource.availability_status] || resource.availability_status}
                </span>
            </Link>
            <div className="resource-tile-content">
                <p className="resource-tile-category">{resource.category?.name || "Uncategorized"}</p>
                <h2 className="resource-tile-heading">
                    <Link className="resource-tile-title" to={`/resources/${resource.id}`}>
                        {resource.title}
                    </Link>
                </h2>
                <p className="resource-tile-description">{resource.description}</p>
                <div className="resource-tile-meta">
                    <span>{CONDITION_LABELS[resource.condition] || resource.condition}</span>
                    <span>Near {[resource.location, resource.city, resource.state].filter(Boolean).join(", ")}</span>
                    {resource.distance_km != null && <span>{resource.distance_km} km away</span>}
                </div>
                {resource.tags?.length > 0 && (
                    <p className="resource-tags">{resource.tags.slice(0, 4).join(" · ")}</p>
                )}
                <p className="resource-lender">Shared by {resource.owner?.name || "Lendora member"}</p>
                <p className="resource-added">
                    Added {new Date(resource.created_at).toLocaleDateString()}
                </p>
                <div className="resource-card-actions">
                    <Link
                        className="resource-button secondary"
                        to={`/resources/${resource.id}`}
                        aria-label={`View details for ${resource.title}`}
                    >
                        View details
                    </Link>
                    {onToggleFavorite && (!resource.is_owner || allowOwnerFavorite) && (
                        <button
                            className={`resource-icon-button favorite${resource.is_favorite ? " active" : ""}`}
                            type="button"
                            onClick={() => onToggleFavorite(resource)}
                            disabled={favoriteBusy}
                            aria-label={resource.is_favorite ? `Remove ${resource.title} from favorites` : `Save ${resource.title} to favorites`}
                            aria-pressed={Boolean(resource.is_favorite)}
                        >
                            <Heart size={18} fill={resource.is_favorite ? "currentColor" : "none"} aria-hidden="true" />
                        </button>
                    )}
                    {manage && (
                        <>
                        <Link
                            className="resource-button secondary"
                            to={`/resources/${resource.id}/edit`}
                            aria-label={`Edit ${resource.title}`}
                        >
                            Edit
                        </Link>
                        <label className="resource-status-control">
                            <span className="sr-only">Availability</span>
                            <select
                                aria-label={`Availability for ${resource.title}`}
                                value={resource.availability_status}
                                disabled={resource.availability_status === "borrowed"}
                                onChange={(event) => onAvailability(resource.id, event.target.value)}
                            >
                                {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                                    <option
                                        key={value}
                                        value={value}
                                        disabled={["borrowed", "pending"].includes(value) && resource.availability_status !== value}
                                    >
                                        {label}
                                    </option>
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
                        </>
                    )}
                </div>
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
    const [searchParams, setSearchParams] = useSearchParams();
    const [resources, setResources] = useState(EMPTY_PAGE);
    const [searchMessage, setSearchMessage] = useState("");
    const initialCityFilter = useRef(searchParams.get("city"));
    const initialStateFilter = useRef(searchParams.get("state"));
    const [search, setSearch] = useState(() => searchParams.get("search") || "");
    const [locationSearch, setLocationSearch] = useState(() => searchParams.get("location") || "");
    const [origin, setOrigin] = useState(discoveryOrigin);
    const [manualCoordinates, setManualCoordinates] = useState(() => ({
        latitude: discoveryOrigin?.latitude ?? "",
        longitude: discoveryOrigin?.longitude ?? "",
    }));
    const [city, setCity] = useState(() => searchParams.get("city") || "");
    const [state, setState] = useState(() => searchParams.get("state") || "");
    const [selectedLocation, setSelectedLocation] = useState(discoveryOrigin);
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [locationOptionsOpen, setLocationOptionsOpen] = useState(() => Boolean(
        discoveryOrigin
        || searchParams.has("location")
        || searchParams.has("city")
        || searchParams.has("state")
        || searchParams.has("distance_km"),
    ));
    const [savingLocation, setSavingLocation] = useState(false);
    const [locationNotice, setLocationNotice] = useState("");
    const [locationReady, setLocationReady] = useState(() => !localStorage.getItem("accessToken"));
    const [locating, setLocating] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [favoritePendingIds, setFavoritePendingIds] = useState([]);
    const apiFilters = new URLSearchParams(searchParams);
    apiFilters.delete("view");
    const filterKey = apiFilters.toString();
    const category = searchParams.get("category") || "";
    const condition = searchParams.get("condition") || "";
    const availability = searchParams.has("availability")
        ? searchParams.get("availability")
        : "available";
    const sort = searchParams.get("sort") || "recent";
    const aiSearch = searchParams.get("ai") === "1";
    const distance = searchParams.get("distance_km") || "";
    const view = searchParams.get("view") === "map" ? "map" : "list";
    const page = Number(searchParams.get("page") || 1);
    const radiusChoices = ["1", "5", "10", "25"];
    const distanceChoice = radiusChoices.includes(distance) ? distance : distance ? "custom" : "";
    const [customDistance, setCustomDistance] = useState(() => (
        distance && !radiusChoices.includes(distance) ? distance : ""
    ));

    useEffect(() => {
        if (!localStorage.getItem("accessToken")) {
            return undefined;
        }
        let active = true;
        api.get("/api/auth/location/")
            .then(({ data }) => {
                if (!active) return;
                if (!initialCityFilter.current) setCity(data.city || "");
                if (!initialStateFilter.current) setState(data.state || "");
                if (discoveryOrigin || data.latitude == null || data.longitude == null) return;
                const preferred = {
                    latitude: Number(data.latitude),
                    longitude: Number(data.longitude),
                };
                discoveryOrigin = preferred;
                setOrigin(preferred);
                setManualCoordinates(preferred);
                setSelectedLocation(preferred);
            })
            .catch((requestError) => {
                if (active) setError(getErrorMessage(requestError));
            })
            .finally(() => {
                if (active) setLocationReady(true);
            });
        return () => {
            active = false;
        };
    }, []);

    function updateFilter(key, value, keepEmpty = false) {
        const next = new URLSearchParams(searchParams);
        if (value || keepEmpty) next.set(key, value);
        else next.delete(key);
        next.delete("page");
        setLoading(true);
        setSearchParams(next);
    }

    function updateView(nextView) {
        const next = new URLSearchParams(searchParams);
        next.set("view", nextView);
        setSearchParams(next);
    }

    useEffect(() => {
        if (!locationReady) return undefined;
        let active = true;
        const params = Object.fromEntries(new URLSearchParams(filterKey).entries());
        delete params.view;
        if (origin) {
            params.sort = sort;
            params.latitude = origin.latitude;
            params.longitude = origin.longitude;
        } else {
            params.sort = sort === "nearest" ? "recent" : sort;
            delete params.distance_km;
        }
        const requestSearch = aiSearch && params.search?.trim().length >= 2;
        if (aiSearch) {
            params.q = params.search || "";
            delete params.search;
            delete params.ai;
        }
        const endpoint = requestSearch ? "/api/ai/search/" : "/api/resources/";
        api.get(endpoint, { params })
            .then(({ data }) => {
                if (active) {
                    setResources(data);
                    setSearchMessage(data.message || "");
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
    }, [filterKey, origin, sort, aiSearch, locationReady]);

    function applySearch(event) {
        event.preventDefault();
        if (aiSearch && search.trim().length < 2) {
            setError("Enter at least 2 characters to use AI semantic search.");
            return;
        }
        const next = new URLSearchParams(searchParams);
        if (search.trim()) next.set("search", search.trim());
        else next.delete("search");
        if (locationSearch.trim()) next.set("location", locationSearch.trim());
        else next.delete("location");
        if (city.trim()) next.set("city", city.trim());
        else next.delete("city");
        if (state.trim()) next.set("state", state.trim());
        else next.delete("state");
        if (distanceChoice === "custom" && customDistance !== "") {
            const radius = Number(customDistance);
            if (!Number.isFinite(radius) || radius < 0.1 || radius > 500) {
                setError("Enter a custom radius between 0.1 and 500 km.");
                return;
            }
            next.set("distance_km", customDistance);
        }
        next.delete("page");
        setError("");
        setLoading(true);
        setSearchParams(next);
    }

    function toggleAISearch(event) {
        const next = new URLSearchParams(searchParams);
        if (event.target.checked) {
            if (search.trim().length < 2) {
                setError("Enter at least 2 characters before enabling AI semantic search.");
                return;
            }
            next.set("search", search.trim());
            next.set("ai", "1");
        } else {
            next.delete("ai");
        }
        next.delete("page");
        setError("");
        setLoading(true);
        setSearchParams(next);
    }

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            setError("Location access is not available in this browser.");
            return;
        }
        setLocating(true);
        setError("");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                const nextOrigin = { latitude: coords.latitude, longitude: coords.longitude };
                discoveryOrigin = nextOrigin;
                setOrigin(nextOrigin);
                setManualCoordinates(nextOrigin);
                setSelectedLocation(nextOrigin);
                setLocating(false);
            },
            () => {
                setError("Location could not be determined. Check browser location permissions and try again.");
                setLocating(false);
            },
            { enableHighAccuracy: false, maximumAge: 600000, timeout: 10000 },
        );
    }

    function applyManualCoordinates() {
        const latitude = Number(manualCoordinates.latitude);
        const longitude = Number(manualCoordinates.longitude);
        if (
            manualCoordinates.latitude === ""
            || manualCoordinates.longitude === ""
            || !Number.isFinite(latitude)
            || !Number.isFinite(longitude)
            || latitude < -90
            || latitude > 90
            || longitude < -180
            || longitude > 180
        ) {
            setError("Enter a valid latitude and longitude, or choose a point on the map.");
            return;
        }
        const nextOrigin = { latitude, longitude };
        discoveryOrigin = nextOrigin;
        setOrigin(nextOrigin);
        setSelectedLocation(nextOrigin);
        setError("");
        setLocationNotice("Location selected. It is not shared with other users.");
    }

    function chooseMapLocation() {
        if (!selectedLocation) {
            setError("Select a point on the map first.");
            return;
        }
        const nextOrigin = {
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
        };
        discoveryOrigin = nextOrigin;
        setOrigin(nextOrigin);
        setManualCoordinates(nextOrigin);
        setShowLocationPicker(false);
        setError("");
        setLocationNotice("Location selected. It is not shared with other users.");
    }

    function clearLocation() {
        discoveryOrigin = null;
        setOrigin(null);
        setManualCoordinates({ latitude: "", longitude: "" });
        setSelectedLocation(null);
        setLocationNotice("Location cleared. Nearby filtering is off.");
        const next = new URLSearchParams(searchParams);
        next.delete("distance_km");
        if (next.get("sort") === "nearest") next.delete("sort");
        setLoading(true);
        setSearchParams(next);
    }

    async function savePreferredLocation() {
        if (!origin) {
            setError("Choose a location before saving your preference.");
            return;
        }
        setSavingLocation(true);
        setError("");
        try {
            await api.put("/api/auth/location/", {
                latitude: origin.latitude,
                longitude: origin.longitude,
                city,
                state,
            });
            setLocationNotice("Your preferred location was saved to your account.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSavingLocation(false);
        }
    }

    async function toggleFavorite(resource) {
        if (!localStorage.getItem("accessToken")) {
            setError("Sign in to save resources to your favorites.");
            return;
        }
        if (favoritePendingIds.includes(resource.id)) return;
        const nextIsFavorite = !resource.is_favorite;
        setFavoritePendingIds((current) => [...current, resource.id]);
        setResources((current) => ({
            ...current,
            results: current.results.map((item) => (
                item.id === resource.id ? { ...item, is_favorite: nextIsFavorite } : item
            )),
        }));
        setError("");
        try {
            const action = nextIsFavorite ? "post" : "delete";
            await api[action](`/api/favourites/${resource.id}/`);
        } catch (requestError) {
            setResources((current) => ({
                ...current,
                results: current.results.map((item) => (
                    item.id === resource.id ? { ...item, is_favorite: resource.is_favorite } : item
                )),
            }));
            setError(getErrorMessage(requestError));
        } finally {
            setFavoritePendingIds((current) => current.filter((id) => id !== resource.id));
        }
    }

    const pages = Math.ceil(resources.count / 12);
    return (
        <ResourceShell
            eyebrow="Share more, waste less"
            title="Find a resource nearby"
            description="Find useful items shared by your neighbors. Search by name, then narrow results with a few simple filters."
            action={localStorage.getItem("accessToken") && (
                <Link className="resource-button primary" to="/resources/new">
                    <PackagePlus size={17} aria-hidden="true" /> Add a resource
                </Link>
            )}
        >
            <form className="resource-filters discovery-filters" onSubmit={applySearch}>
                <div className="discovery-search-row">
                    <label className="resource-search">
                        <Search size={19} aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Try “drill”, “bike” or “garden tools”"
                            aria-label="Search resources"
                        />
                    </label>
                    <label className="resource-ai-toggle">
                        <input type="checkbox" checked={aiSearch} onChange={toggleAISearch} />
                        <span>Understand what I mean <small>AI search</small></span>
                    </label>
                </div>
                <div className="discovery-basic-filters">
                    <label>
                        <span>Category</span>
                        <select value={category} onChange={(event) => updateFilter("category", event.target.value)}>
                            <option value="">All categories</option>
                            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                    </label>
                    <label>
                        <span>Condition</span>
                        <select value={condition} onChange={(event) => updateFilter("condition", event.target.value)}>
                            <option value="">Any condition</option>
                            {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        <span>Availability</span>
                        <select value={availability} onChange={(event) => updateFilter("availability", event.target.value, true)}>
                            <option value="">Any availability</option>
                            {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        <span>Sort by</span>
                        <select
                            value={origin || sort !== "nearest" ? sort : "recent"}
                            onChange={(event) => updateFilter("sort", event.target.value)}
                        >
                            <option value="recent">Recently added</option>
                            <option value="oldest">Oldest first</option>
                            <option value="alphabetical">Alphabetical</option>
                            {origin && <option value="nearest">Nearest first</option>}
                        </select>
                    </label>
                </div>
                <details
                    className="discovery-location-options"
                    open={locationOptionsOpen}
                    onToggle={(event) => setLocationOptionsOpen(event.currentTarget.open)}
                >
                    <summary>
                        <MapPin size={17} aria-hidden="true" />
                        <span>
                            <strong>Search by location</strong>
                            <small>Optional — results can be browsed without sharing your location</small>
                        </span>
                    </summary>
                    <div className="discovery-location-fields">
                        <label className="resource-location-filter">
                            <span>Neighborhood or area</span>
                            <input
                                type="search"
                                value={locationSearch}
                                onChange={(event) => setLocationSearch(event.target.value)}
                                placeholder="Neighborhood or town"
                            />
                        </label>
                        <label>
                            <span>City</span>
                            <input
                                type="search"
                                value={city}
                                onChange={(event) => setCity(event.target.value)}
                                placeholder="Optional city"
                            />
                        </label>
                        <label>
                            <span>State / region</span>
                            <input
                                type="search"
                                value={state}
                                onChange={(event) => setState(event.target.value)}
                                placeholder="Optional state or region"
                            />
                        </label>
                        <label>
                            <span>Within</span>
                            <select
                                value={distanceChoice}
                                disabled={!origin}
                                onChange={(event) => {
                                    if (event.target.value === "custom") {
                                        setCustomDistance(distanceChoice === "custom" ? distance : "");
                                        return;
                                    }
                                    setCustomDistance("");
                                    updateFilter("distance_km", event.target.value);
                                }}
                            >
                                <option value="">Any distance</option>
                                {radiusChoices.map((kilometers) => (
                                    <option key={kilometers} value={kilometers}>{kilometers} km</option>
                                ))}
                                <option value="custom">Custom radius</option>
                            </select>
                        </label>
                        {!origin && distance && (
                            <p className="resource-filter-hint">
                                Choose a search point to apply this distance filter.
                            </p>
                        )}
                        {distanceChoice === "custom" && (
                            <label>
                                <span>Custom radius (km)</span>
                                <input
                                    type="number"
                                    min="0.1"
                                    max="500"
                                    step="0.1"
                                    disabled={!origin}
                                    value={customDistance}
                                    onChange={(event) => setCustomDistance(event.target.value)}
                                    onBlur={() => {
                                        const value = Number(customDistance);
                                        if (customDistance && Number.isFinite(value) && value > 0 && value <= 500) {
                                            updateFilter("distance_km", customDistance);
                                        }
                                    }}
                                    aria-label="Custom radius in kilometers"
                                />
                            </label>
                        )}
                        <div className="discovery-location-actions">
                            <button className="resource-button secondary" type="button" onClick={useCurrentLocation} disabled={locating}>
                                <LocateFixed size={17} aria-hidden="true" />
                                {locating ? "Finding location..." : origin ? "Use current location" : "Use my location"}
                            </button>
                            <button
                                className="resource-button secondary"
                                type="button"
                                aria-expanded={showLocationPicker}
                                onClick={() => {
                                    setSelectedLocation(origin);
                                    setShowLocationPicker((open) => !open);
                                }}
                            >
                                <MapPin size={17} aria-hidden="true" />
                                {showLocationPicker ? "Close map picker" : "Choose on map"}
                            </button>
                            {localStorage.getItem("accessToken") && (
                                <button
                                    className="resource-button secondary"
                                    type="button"
                                    onClick={savePreferredLocation}
                                    disabled={!origin || savingLocation}
                                >
                                    <Save size={17} aria-hidden="true" />
                                    {savingLocation ? "Saving..." : "Save my preferred location"}
                                </button>
                            )}
                            {origin && (
                                <button className="resource-button secondary" type="button" onClick={clearLocation}>
                                    Clear location
                                </button>
                            )}
                        </div>
                        <details className="discovery-manual-location">
                            <summary>Enter coordinates manually</summary>
                            <div className="resource-manual-coordinates">
                                <label>
                                    <span>Latitude</span>
                                    <input
                                        type="number"
                                        min="-90"
                                        max="90"
                                        step="0.000001"
                                        value={manualCoordinates.latitude}
                                        onChange={(event) => setManualCoordinates((current) => ({
                                            ...current,
                                            latitude: event.target.value,
                                        }))}
                                        placeholder="e.g. 37.7749"
                                    />
                                </label>
                                <label>
                                    <span>Longitude</span>
                                    <input
                                        type="number"
                                        min="-180"
                                        max="180"
                                        step="0.000001"
                                        value={manualCoordinates.longitude}
                                        onChange={(event) => setManualCoordinates((current) => ({
                                            ...current,
                                            longitude: event.target.value,
                                        }))}
                                        placeholder="e.g. -122.4194"
                                    />
                                </label>
                                <button className="resource-button secondary" type="button" onClick={applyManualCoordinates}>
                                    Set search point
                                </button>
                            </div>
                        </details>
                        <p className="discovery-location-privacy">
                            Your device location is only used to find nearby listings. It is not shown to other users.
                        </p>
                    </div>
                </details>
                <div className="discovery-filter-footer">
                    <span>Filters are optional. Start with a search, or browse everything available.</span>
                    <button className="resource-button primary" type="submit">
                        <Search size={16} aria-hidden="true" />
                        Search resources
                    </button>
                </div>
            </form>

            {searchMessage && <p className="resource-notice success" role="status">{searchMessage}</p>}
            {localStorage.getItem("accessToken") && (
                <>
                    <AIRecommendations categoryId={category} origin={origin} />
                    <AIBorrowingAssistant />
                </>
            )}
            {showLocationPicker && (
                <section className="resource-location-picker" aria-label="Select your approximate location">
                    <div className="resource-location-picker-heading">
                        <div>
                            <h2>Select a search point</h2>
                            <p>Click the map to set an approximate center. This does not grant browser location access. Keyboard users can enter coordinates manually above.</p>
                        </div>
                        <div className="resource-detail-actions">
                            <button className="resource-button primary" type="button" onClick={chooseMapLocation} disabled={!selectedLocation}>
                                Use selected point
                            </button>
                            <button className="resource-button secondary" type="button" onClick={() => setShowLocationPicker(false)}>
                                Close
                            </button>
                        </div>
                    </div>
                    <Suspense fallback={<LoadingState label="Loading map…" />}>
                        <LocationPickerMap
                            origin={origin}
                            selected={selectedLocation}
                            onSelect={setSelectedLocation}
                        />
                    </Suspense>
                </section>
            )}
            {locationNotice && <p className="resource-notice success" role="status">{locationNotice}</p>}
            {categoryError && <p className="resource-notice error" role="alert">{categoryError}</p>}
            {error && <p className="resource-notice error" role="alert">{error}</p>}
            <div className="resource-view-switch" role="group" aria-label="Resource display mode">
                <button
                    className={view === "list" ? "active" : ""}
                    type="button"
                    onClick={() => updateView("list")}
                    aria-pressed={view === "list"}
                >
                    <List size={17} aria-hidden="true" /> List
                </button>
                <button
                    className={view === "map" ? "active" : ""}
                    type="button"
                    onClick={() => updateView("map")}
                    aria-pressed={view === "map"}
                >
                    <MapIcon size={17} aria-hidden="true" /> Map
                </button>
            </div>
            {loading ? (
                <LoadingState label="Loading resources…" />
            ) : resources.results.length === 0 ? (
                <div className="resource-empty">
                    <PackagePlus size={30} aria-hidden="true" />
                    <h2>No resources found</h2>
                    <p>Try changing your filters, or check back as your community shares more.</p>
                </div>
            ) : (
                <>
                    {view === "list" ? (
                        <div className="resource-grid">
                            {resources.results.map((resource) => (
                                <ResourceCard
                                    key={resource.id}
                                    resource={resource}
                                    onToggleFavorite={toggleFavorite}
                                    favoriteBusy={favoritePendingIds.includes(resource.id)}
                                />
                            ))}
                        </div>
                    ) : (
                        <Suspense fallback={<LoadingState label="Loading map…" />}>
                            <ResourceMap resources={resources.results} origin={origin} />
                        </Suspense>
                    )}
                    <Pagination
                        page={page}
                        pages={pages}
                        onChange={(nextPage) => {
                            const next = new URLSearchParams(searchParams);
                            next.set("page", String(nextPage));
                            setLoading(true);
                            setSearchParams(next);
                        }}
                    />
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

export function ResourceFavorites() {
    return <ResourceManager favorites />;
}

function ResourceManager({ admin = false, favorites = false }) {
    const location = useLocation();
    const { categories, error: categoryError } = useCategories();
    const { confirm, dialog } = useConfirmDialog();
    const [resources, setResources] = useState(EMPTY_PAGE);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [availability, setAvailability] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [favoriteRemovalPending, setFavoriteRemovalPending] = useState(false);

    useEffect(() => {
        let active = true;
        const params = { page };
        if (query) params.search = query;
        if (category) params.category = category;
        if (availability) params.availability = availability;
        const endpoint = admin
            ? "/api/resources/"
            : favorites
                ? "/api/favourites/"
                : "/api/resources/my-resources/";
        api.get(endpoint, { params })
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
    }, [admin, favorites, query, category, availability, page, refresh]);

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
        if (!(await confirm({
            title: "Delete this resource?",
            message: `"${resource.title}" will be permanently removed. This cannot be undone.`,
            confirmLabel: "Delete resource",
            danger: true,
        }))) return;
        try {
            await api.delete(`/api/resources/${resource.id}/`);
            setLoading(true);
            setRefresh((current) => current + 1);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }

    async function removeFavorite(resource) {
        if (favoriteRemovalPending) return;
        const previousResources = resources;
        setFavoriteRemovalPending(true);
        setError("");
        setResources((current) => ({
            ...current,
            count: Math.max(0, current.count - 1),
            results: current.results.filter((item) => item.id !== resource.id),
        }));
        try {
            await api.delete(`/api/favourites/${resource.id}/`);
        } catch (requestError) {
            setResources(previousResources);
            setError(getErrorMessage(requestError));
        } finally {
            setFavoriteRemovalPending(false);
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
            eyebrow={admin ? "Platform administration" : favorites ? "Your saved resources" : "Your sharing shelf"}
            title={admin ? "Manage all resources" : favorites ? "Favorites" : "My resources"}
            description={admin
                ? "Review and update resource listings shared across the community."
                : favorites
                    ? "The community resources you have saved, including items that may no longer be available."
                    : "Keep your listings current so neighbors know what they can borrow."}
            action={!admin && !favorites && (
                <Link className="resource-button primary" to="/resources/new">
                    <PackagePlus size={17} aria-hidden="true" /> Add a resource
                </Link>
            )}
        >
            <form className="resource-filters manager-filters" onSubmit={applySearch}>
                <div className="resource-search-group">
                    <label className="resource-search">
                        <Search size={18} aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search your resources..."
                            aria-label="Search your resources"
                        />
                    </label>
                    <button className="resource-button primary" type="submit">Search</button>
                </div>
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
                <div role="status" aria-label="Loading resources">
                    <span className="ui-visually-hidden">Loading resources...</span>
                    <SkeletonGrid className="resource-grid" count={6} />
                </div>
            ) : resources.results.length === 0 ? (
                <div className="resource-empty">
                    <PackagePlus size={30} aria-hidden="true" />
                    <h2>{admin ? "No resource listings yet" : favorites ? "No favorites saved yet" : "Your sharing shelf is empty"}</h2>
                    <p>{admin
                        ? "New listings will appear here."
                        : favorites
                            ? "Browse resources and use the heart button to save items for later."
                            : "Add a resource and make it available to your neighbors."}</p>
                    {favorites && <Link className="resource-button primary" to="/resources">Browse resources</Link>}
                    {!admin && !favorites && <Link className="resource-button primary" to="/resources/new">Add your first resource</Link>}
                </div>
            ) : (
                <>
                    <div className="resource-grid">
                        {resources.results.map((resource) => (
                            <ResourceCard
                                key={resource.id}
                                resource={resource}
                                manage={!favorites}
                                allowOwnerFavorite={favorites}
                                favoriteBusy={favoriteRemovalPending}
                                onToggleFavorite={favorites ? removeFavorite : undefined}
                                onDelete={deleteResource}
                                onAvailability={changeAvailability}
                            />
                        ))}
                    </div>
                    <Pagination page={page} pages={pages} onChange={(nextPage) => { setLoading(true); setPage(nextPage); }} />
                </>
            )}
            {dialog}
        </ResourceShell>
    );
}

const EMPTY_FORM = {
    title: "",
    description: "",
    category_id: "",
    condition: "good",
    location: "",
    tags: "",
    city: "",
    state: "",
    latitude: "",
    longitude: "",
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
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isEditing) return undefined;
        let active = true;
        api.get(`/api/resources/${id}/`)
            .then(({ data }) => {
                if (!active) return;
                if (!data.is_owner && localStorage.getItem("userRole") !== "admin") {
                    setError("You can only edit your own resources.");
                    setResource(null);
                    return;
                }
                setResource(data);
                setForm({
                    title: data.title,
                    description: data.description,
                    category_id: String(data.category.id),
                    condition: data.condition,
                    location: data.location,
                    tags: (data.tags || []).join(", "),
                    city: data.city || "",
                    state: data.state || "",
                    latitude: data.latitude ?? "",
                    longitude: data.longitude ?? "",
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
        if (fieldErrors[name]) {
            setFieldErrors((current) => ({ ...current, [name]: "" }));
        }
    }

    async function submit(event) {
        event.preventDefault();
        setError("");
        const nextErrors = {};
        if (!form.title.trim()) nextErrors.title = "Enter a resource title.";
        if (!form.description.trim()) nextErrors.description = "Enter a description for your resource.";
        if (!form.category_id) nextErrors.category_id = "Choose a category.";
        if (!form.location.trim()) nextErrors.location = "Enter an approximate pickup area.";
        const hasLat = form.latitude !== "" && form.latitude != null;
        const hasLng = form.longitude !== "" && form.longitude != null;
        if (hasLat !== hasLng) {
            if (!hasLat) nextErrors.latitude = "Enter latitude along with longitude.";
            if (!hasLng) nextErrors.longitude = "Enter longitude along with latitude.";
        } else if (hasLat && hasLng) {
            const lat = Number(form.latitude);
            const lng = Number(form.longitude);
            if (!Number.isFinite(lat) || lat < -90 || lat > 90) nextErrors.latitude = "Latitude must be between -90 and 90.";
            if (!Number.isFinite(lng) || lng < -180 || lng > 180) nextErrors.longitude = "Longitude must be between -180 and 180.";
        }
        const minDays = form.minimum_lending_days === "" ? null : Number(form.minimum_lending_days);
        const maxDays = form.maximum_lending_days === "" ? null : Number(form.maximum_lending_days);
        if (minDays !== null && (!Number.isInteger(minDays) || minDays < 1)) {
            nextErrors.minimum_lending_days = "Minimum days must be at least 1.";
        }
        if (maxDays !== null && (!Number.isInteger(maxDays) || maxDays < 1)) {
            nextErrors.maximum_lending_days = "Maximum days must be at least 1.";
        }
        if (minDays !== null && maxDays !== null && minDays > maxDays) {
            nextErrors.maximum_lending_days = "Maximum days must be at least the minimum days.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            const firstKey = [
                "title",
                "description",
                "category_id",
                "location",
                "latitude",
                "longitude",
                "minimum_lending_days",
                "maximum_lending_days",
            ].find((key) => nextErrors[key]);
            if (firstKey) document.getElementById(`resource-field-${firstKey}`)?.focus();
            return;
        }
        setFieldErrors({});
        setSaving(true);
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => {
            if (key === "tags") {
                const tags = value.split(",").map((tag) => tag.trim()).filter(Boolean);
                payload.append(key, JSON.stringify(tags));
            } else {
                payload.append(key, value);
            }
        });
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
                <LoadingState label="Loading resource details…" />
            ) : isEditing && !resource ? (
                <p className="resource-notice error" role="alert">{error || "Unable to edit this resource."}</p>
            ) : (
                <form className="resource-editor" onSubmit={submit} noValidate>
                    {(categoryError || error) && (
                        <p className="resource-notice error" role="alert">{error || categoryError}</p>
                    )}
                    <div className="resource-form-grid">
                        <label className="resource-field full" htmlFor="resource-field-title">
                            <span>Resource title</span>
                            <input
                                id="resource-field-title"
                                name="title"
                                value={form.title}
                                onChange={updateField}
                                maxLength="160"
                                required
                                aria-invalid={Boolean(fieldErrors.title) || undefined}
                                aria-describedby={fieldErrors.title ? "resource-error-title" : undefined}
                            />
                            {fieldErrors.title && <p id="resource-error-title" className="field-error" role="alert">{fieldErrors.title}</p>}
                        </label>
                        <label className="resource-field full" htmlFor="resource-field-description">
                            <span>Description</span>
                            <textarea
                                id="resource-field-description"
                                name="description"
                                rows="5"
                                value={form.description}
                                onChange={updateField}
                                required
                                aria-invalid={Boolean(fieldErrors.description) || undefined}
                                aria-describedby={fieldErrors.description ? "resource-error-description" : undefined}
                            />
                            {fieldErrors.description && <p id="resource-error-description" className="field-error" role="alert">{fieldErrors.description}</p>}
                        </label>
                        <div className="full">
                            <AIDescriptionGenerator
                                title={form.title}
                                categoryId={form.category_id}
                                condition={form.condition}
                                onApply={(description) => setForm((current) => ({ ...current, description }))}
                            />
                        </div>
                        <label className="resource-field full">
                            <span>Search tags (comma separated, optional)</span>
                            <input
                                name="tags"
                                value={form.tags}
                                onChange={updateField}
                                maxLength="500"
                                placeholder="e.g. gardening, outdoor, lawn"
                            />
                        </label>
                        <label className="resource-field" htmlFor="resource-field-category_id">
                            <span>Category</span>
                            <select
                                id="resource-field-category_id"
                                name="category_id"
                                value={form.category_id}
                                onChange={updateField}
                                required
                                aria-invalid={Boolean(fieldErrors.category_id) || undefined}
                                aria-describedby={fieldErrors.category_id ? "resource-error-category_id" : undefined}
                            >
                                <option value="">Choose a category</option>
                                {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </select>
                            {fieldErrors.category_id && <p id="resource-error-category_id" className="field-error" role="alert">{fieldErrors.category_id}</p>}
                        </label>
                        <label className="resource-field">
                            <span>Condition</span>
                            <select name="condition" value={form.condition} onChange={updateField} required>
                                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </label>
                        <label className="resource-field" htmlFor="resource-field-location">
                            <span>Approximate pickup area</span>
                            <input
                                id="resource-field-location"
                                name="location"
                                value={form.location}
                                onChange={updateField}
                                maxLength="180"
                                placeholder="Neighborhood or town only"
                                required
                                aria-invalid={Boolean(fieldErrors.location) || undefined}
                                aria-describedby={fieldErrors.location ? "resource-error-location" : undefined}
                            />
                            {fieldErrors.location && <p id="resource-error-location" className="field-error" role="alert">{fieldErrors.location}</p>}
                        </label>
                        <label className="resource-field">
                            <span>City</span>
                            <input name="city" value={form.city} onChange={updateField} maxLength="100" />
                        </label>
                        <label className="resource-field">
                            <span>State / region</span>
                            <input name="state" value={form.state} onChange={updateField} maxLength="100" />
                        </label>
                        <label className="resource-field">
                            <span>Availability</span>
                            <select
                                name="availability_status"
                                value={form.availability_status}
                                disabled={isEditing && form.availability_status === "borrowed"}
                                onChange={updateField}
                                required
                            >
                                {Object.entries(AVAILABILITY_LABELS).map(([value, label]) => (
                                    <option
                                        key={value}
                                        value={value}
                                        disabled={["borrowed", "pending"].includes(value) && form.availability_status !== value}
                                    >
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="resource-coordinate-fields full">
                            <p>Optional: add coordinates for nearby sorting. Use the center of your neighborhood, never your home address.</p>
                            <label className="resource-field" htmlFor="resource-field-latitude">
                                <span>Approximate latitude</span>
                                <input
                                    id="resource-field-latitude"
                                    name="latitude"
                                    type="number"
                                    min="-90"
                                    max="90"
                                    step="0.000001"
                                    value={form.latitude}
                                    onChange={updateField}
                                    aria-invalid={Boolean(fieldErrors.latitude) || undefined}
                                    aria-describedby={fieldErrors.latitude ? "resource-error-latitude" : undefined}
                                />
                                {fieldErrors.latitude && <p id="resource-error-latitude" className="field-error" role="alert">{fieldErrors.latitude}</p>}
                            </label>
                            <label className="resource-field" htmlFor="resource-field-longitude">
                                <span>Approximate longitude</span>
                                <input
                                    id="resource-field-longitude"
                                    name="longitude"
                                    type="number"
                                    min="-180"
                                    max="180"
                                    step="0.000001"
                                    value={form.longitude}
                                    onChange={updateField}
                                    aria-invalid={Boolean(fieldErrors.longitude) || undefined}
                                    aria-describedby={fieldErrors.longitude ? "resource-error-longitude" : undefined}
                                />
                                {fieldErrors.longitude && <p id="resource-error-longitude" className="field-error" role="alert">{fieldErrors.longitude}</p>}
                            </label>
                        </div>
                        <fieldset className="resource-duration full">
                            <legend>Borrowing duration (optional)</legend>
                            <label className="resource-field" htmlFor="resource-field-minimum_lending_days">
                                <span>Minimum days</span>
                                <input
                                    id="resource-field-minimum_lending_days"
                                    name="minimum_lending_days"
                                    type="number"
                                    min="1"
                                    value={form.minimum_lending_days}
                                    onChange={updateField}
                                    aria-invalid={Boolean(fieldErrors.minimum_lending_days) || undefined}
                                    aria-describedby={fieldErrors.minimum_lending_days ? "resource-error-min-days" : undefined}
                                />
                                {fieldErrors.minimum_lending_days && <p id="resource-error-min-days" className="field-error" role="alert">{fieldErrors.minimum_lending_days}</p>}
                            </label>
                            <label className="resource-field" htmlFor="resource-field-maximum_lending_days">
                                <span>Maximum days</span>
                                <input
                                    id="resource-field-maximum_lending_days"
                                    name="maximum_lending_days"
                                    type="number"
                                    min="1"
                                    value={form.maximum_lending_days}
                                    onChange={updateField}
                                    aria-invalid={Boolean(fieldErrors.maximum_lending_days) || undefined}
                                    aria-describedby={fieldErrors.maximum_lending_days ? "resource-error-max-days" : undefined}
                                />
                                {fieldErrors.maximum_lending_days && <p id="resource-error-max-days" className="field-error" role="alert">{fieldErrors.maximum_lending_days}</p>}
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
                                {existingImages.map((image, index) => (
                                    <div className="resource-image-preview" key={`existing-${image.id}`}>
                                        <ResourceImage image={image.image} title={`Existing resource photo ${index + 1}`} />
                                        <button
                                            type="button"
                                            onClick={() => setRemovedImages((current) => [...current, image.id])}
                                            aria-label={`Remove existing image ${index + 1}`}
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
                    <AIImageSuggestions
                        image={files[0]}
                        onApply={(suggestions) => setForm((current) => ({
                            ...current,
                            title: suggestions.title || current.title,
                            category_id: suggestions.category_id
                                ? String(suggestions.category_id)
                                : current.category_id,
                            tags: suggestions.tags?.length
                                ? [...new Set([...current.tags.split(",").map((tag) => tag.trim()).filter(Boolean), ...suggestions.tags])].join(", ")
                                : current.tags,
                        }))}
                    />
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
    const [favoriteError, setFavoriteError] = useState("");
    const [favoritePending, setFavoritePending] = useState(false);
    const [requestFormOpen, setRequestFormOpen] = useState(false);
    const [borrowRequest, setBorrowRequest] = useState(null);
    useEffect(() => {
        let active = true;
        api.get(`/api/resources/${id}/`)
            .then(({ data }) => {
                if (active) {
                    setResource(data);
                    if (data?.title) document.title = `${data.title} — Lendora`;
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
    }, [id]);

    async function toggleFavorite() {
        if (!localStorage.getItem("accessToken")) {
            setFavoriteError("Sign in to save resources to your favorites.");
            return;
        }
        if (favoritePending) return;
        const wasFavorite = resource.is_favorite;
        setFavoritePending(true);
        setResource((current) => ({ ...current, is_favorite: !wasFavorite }));
        setFavoriteError("");
        try {
            const action = wasFavorite ? "delete" : "post";
            await api[action](`/api/favourites/${resource.id}/`);
        } catch (requestError) {
            setResource((current) => ({ ...current, is_favorite: wasFavorite }));
            setFavoriteError(getErrorMessage(requestError));
        } finally {
            setFavoritePending(false);
        }
    }

    const images = resource?.images || [];
    const selectedImage = images[activeImage]?.image;
    return (
        <ResourceShell
            eyebrow={resource?.category?.name || "Community resource"}
            title={resource?.title || "Resource details"}
            description="A closer look at a resource shared with the Lendora community."
            action={resource && (
                <div className="resource-detail-actions">
                    {!resource.is_owner && (
                        <button
                            className={`resource-button secondary${resource.is_favorite ? " favorite-active" : ""}`}
                            type="button"
                            onClick={toggleFavorite}
                            disabled={favoritePending}
                            aria-pressed={Boolean(resource.is_favorite)}
                        >
                            <Heart size={17} fill={resource.is_favorite ? "currentColor" : "none"} aria-hidden="true" />
                            {favoritePending ? "Saving…" : resource.is_favorite ? "Saved" : "Save"}
                        </button>
                    )}
                    {(resource.is_owner || localStorage.getItem("userRole") === "admin") && (
                        <Link className="resource-button secondary" to={`/resources/${resource.id}/edit`}>Edit resource</Link>
                    )}
                </div>
            )}
        >
            {loading ? (
                <LoadingState label="Loading resource…" />
            ) : error ? (
                <p className="resource-notice error" role="alert">{error}</p>
            ) : resource && (
                <div className="resource-detail-layout">
                    {favoriteError && <p className="resource-notice error" role="alert">{favoriteError}</p>}
                    {localStorage.getItem("accessToken") && !resource.is_owner && (
                    <Link className="resource-button secondary" to={`/submit-report?resource_id=${resource.id}`}>
                        Report this listing
                    </Link>
                    )}
                    <section className="resource-gallery">
                        <div className="resource-gallery-main">
                            <ResourceImage
                                image={selectedImage}
                                title={images.length > 1
                                    ? `${resource.title} — photo ${activeImage + 1} of ${images.length}`
                                    : resource.title}
                            />
                        </div>
                        {images.length > 1 && (
                            <div className="resource-gallery-thumbnails" role="group" aria-label="Resource photo gallery">
                                {images.map((image, index) => (
                                    <button
                                        key={image.id}
                                        type="button"
                                        className={index === activeImage ? "active" : ""}
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Show photo ${index + 1} of ${images.length}`}
                                        aria-pressed={index === activeImage}
                                    >
                                        <ResourceImage image={image.image} title="" decorative />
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
                            <div>
                                <dt>Approximate area</dt>
                                <dd>{[resource.location, resource.city, resource.state].filter(Boolean).join(", ")}</dd>
                            </div>
                            {resource.distance_km != null && (
                                <div><dt>Approximate distance</dt><dd>{resource.distance_km} km</dd></div>
                            )}
                            <div><dt>Condition</dt><dd>{CONDITION_LABELS[resource.condition]}</dd></div>
                            <div>
                                <dt>Borrowing duration</dt>
                                <dd>
                                    {resource.minimum_lending_days || resource.maximum_lending_days
                                        ? `${resource.minimum_lending_days || "Any"}–${resource.maximum_lending_days || "Any"} days`
                                        : "Not specified"}
                                </dd>
                            </div>
                            <div>
                                <dt>Shared by</dt>
                                <dd>
                                    {resource.owner_profile_id
                                        ? <Link to={`/profiles/${resource.owner_profile_id}`}>{resource.owner?.name}</Link>
                                        : resource.owner?.name || "Lendora member"}
                                </dd>
                            </div>
                            <div><dt>Date added</dt><dd>{new Date(resource.created_at).toLocaleDateString()}</dd></div>
                        </dl>
                        {borrowRequest ? (
                            <p className="resource-notice success" role="status">
                                Your request was sent.{" "}
                                <Link to={`/borrow-requests/${borrowRequest.id}`}>View request details</Link>
                            </p>
                        ) : !localStorage.getItem("accessToken") ? (
                            <Link className="resource-button primary resource-borrow-button" to="/login">
                                Sign in to request this resource
                            </Link>
                        ) : resource.is_owner ? (
                            <p className="resource-coming-soon">You own this resource and cannot request to borrow it.</p>
                        ) : resource.availability_status !== "available" ? (
                            <button className="resource-button primary resource-borrow-button" type="button" disabled>
                                Currently unavailable
                            </button>
                        ) : (
                            <button
                                className="resource-button primary resource-borrow-button"
                                type="button"
                                aria-expanded={requestFormOpen}
                                onClick={() => setRequestFormOpen((open) => !open)}
                            >
                                {requestFormOpen ? "Close request form" : "Request to borrow"}
                            </button>
                        )}
                        {requestFormOpen && (
                            <BorrowRequestForm
                                resource={resource}
                                onCancel={() => setRequestFormOpen(false)}
                                onSuccess={(created) => {
                                    setBorrowRequest(created);
                                    setRequestFormOpen(false);
                                }}
                            />
                        )}
                        <ResourceReviewsSection resourceId={resource.id} isOwner={resource.is_owner} />
                        {resource.owner_profile_id && (
                            <ProfileReviewsSection userId={resource.owner_profile_id} compact />
                        )}
                    </section>
                </div>
            )}
        </ResourceShell>
    );
}

export function CategoryManager() {
    const { confirm, dialog } = useConfirmDialog();
    const [refresh, setRefresh] = useState(0);
    const { categories, error: categoryError } = useCategories(refresh);
    const [draft, setDraft] = useState({ name: "", description: "", image: null });
    const [editing, setEditing] = useState(null);
    const [draftNameError, setDraftNameError] = useState("");
    const [editNameError, setEditNameError] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [busy, setBusy] = useState(false);
    async function createCategory(event) {
        event.preventDefault();
        if (!draft.name.trim()) {
            setDraftNameError("Enter a category name.");
            document.getElementById("new-category-name")?.focus();
            return;
        }
        setDraftNameError("");
        setBusy(true);
        setError("");
        const payload = new FormData();
        payload.append("name", draft.name.trim());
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
        if (!editing.name.trim()) {
            setEditNameError("Enter a category name.");
            document.getElementById("edit-category-name")?.focus();
            return;
        }
        setEditNameError("");
        setBusy(true);
        setError("");
        const payload = new FormData();
        payload.append("name", editing.name.trim());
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
        if (!(await confirm({
            title: "Delete this category?",
            message: `Delete "${category.name}"? Resources associated with it may prevent deletion.`,
            confirmLabel: "Delete category",
            danger: true,
        }))) return;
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
                <form className="resource-editor category-form" onSubmit={createCategory} noValidate>
                    <h2>Add category</h2>
                    <label className="resource-field" htmlFor="new-category-name">
                        <span>Name</span>
                        <input
                            id="new-category-name"
                            required
                            maxLength="100"
                            value={draft.name}
                            aria-invalid={Boolean(draftNameError) || undefined}
                            aria-describedby={draftNameError ? "new-category-name-error" : undefined}
                            onChange={(event) => {
                                setDraft({ ...draft, name: event.target.value });
                                if (draftNameError) setDraftNameError("");
                            }}
                        />
                        {draftNameError && <p id="new-category-name-error" className="field-error" role="alert">{draftNameError}</p>}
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
                                <form className="category-edit-form" onSubmit={saveCategory} noValidate>
                                    <label className="resource-field" htmlFor="edit-category-name">
                                        <span>Name</span>
                                        <input
                                            id="edit-category-name"
                                            required
                                            maxLength="100"
                                            value={editing.name}
                                            aria-invalid={Boolean(editNameError) || undefined}
                                            aria-describedby={editNameError ? "edit-category-name-error" : undefined}
                                            onChange={(event) => {
                                                setEditing({ ...editing, name: event.target.value });
                                                if (editNameError) setEditNameError("");
                                            }}
                                        />
                                        {editNameError && <p id="edit-category-name-error" className="field-error" role="alert">{editNameError}</p>}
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
                                        <button className="resource-button secondary" type="button" onClick={() => { setEditing(null); setEditNameError(""); }}>Cancel</button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div>
                                        <strong>{category.name}</strong>
                                        <p>{category.description || "No description"} · {category.resource_count ?? 0} resource{category.resource_count === 1 ? "" : "s"}</p>
                                        <Link to={`/resources?category=${category.id}`} aria-label={`View resources in ${category.name}`}>View associated resources</Link>
                                    </div>
                                    <div className="resource-card-actions">
                                        <button
                                            className="resource-button secondary"
                                            type="button"
                                            aria-label={`Edit category ${category.name}`}
                                            onClick={() => { setEditing({ ...category, image: null }); setEditNameError(""); }}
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
            {dialog}
        </ResourceShell>
    );
}

