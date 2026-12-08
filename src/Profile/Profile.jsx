import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Camera, MapPin, Pencil, UserRound } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { API_URL } from "../auth/api.js";
import { getErrorMessage } from "../auth/errors.js";
import { ProfileReviewsSection } from "../Reviews/Reviews.jsx";
import { LoadingState } from "../UI/Feedback.jsx";
import "./Profile.css";

const EMPTY_FORM = {
    full_name: "",
    email: "",
    phone_number: "",
    bio: "",
    city: "",
    location: "",
};

function formatDate(value) {
    if (!value) return "Not available";
    return new Date(value).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
    });
}

function imageUrl(image) {
    if (!image) return "";
    return image.startsWith("http") ? image : `${API_URL}${image}`;
}

function ProfileAvatar({ profile, large = false }) {
    const picture = imageUrl(profile.profile_picture);
    if (picture) {
        return (
            <img
                className={`profile-avatar${large ? " large" : ""}`}
                src={picture}
                alt={`${profile.full_name}'s profile`}
            />
        );
    }
    return (
        <div className={`profile-avatar profile-avatar-placeholder${large ? " large" : ""}`} aria-hidden="true">
            {profile.full_name?.trim().charAt(0).toUpperCase() || <UserRound size={large ? 42 : 22} />}
        </div>
    );
}

function ProfileTopbar({ backTo = "/resources", backLabel = "Browse resources" }) {
    return (
        <>
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <header className="profile-topbar">
                <Link to="/" className="profile-brand" aria-label="Lendora home">
                    <span className="profile-brand-mark" aria-hidden="true">L</span>
                    Lendora
                </Link>
                <Link className="profile-back-link" to={backTo}>
                    <ArrowLeft size={16} aria-hidden="true" />
                    {backLabel}
                </Link>
            </header>
        </>
    );
}

function ResourceList({ resources, emptyMessage }) {
    if (!resources?.length) {
        return <p className="profile-empty">{emptyMessage}</p>;
    }
    return (
        <div className="profile-resource-grid">
            {resources.map((resource) => (
                <Link className="profile-resource-card" to={`/resources/${resource.id}`} key={resource.id}>
                    {resource.image ? (
                        <img src={imageUrl(resource.image)} alt="" loading="lazy" decoding="async" />
                    ) : (
                        <div className="profile-resource-placeholder" aria-hidden="true">
                            <UserRound size={24} />
                        </div>
                    )}
                    <div className="profile-resource-info">
                        <span className="profile-resource-category">{resource.category}</span>
                        <strong>{resource.title}</strong>
                        <span>{resource.approximate_location || "Community listing"} · {resource.condition}</span>
                        <span className={`profile-availability status-${resource.availability_status}`}>
                            {resource.availability_status.replaceAll("_", " ")}
                        </span>
                    </div>
                </Link>
            ))}
        </div>
    );
}

function ProfilePage({ profile, own = false }) {
    const activity = profile.activity;
    return (
        <>
            <ProfileTopbar />
            <main className="profile-content" id="main-content" tabIndex={-1}>
                <section className="profile-hero">
                    <ProfileAvatar profile={profile} large />
                    <div className="profile-identity">
                        <p className="profile-eyebrow">{own ? "Your community profile" : "Community member"}</p>
                        <h1>{profile.full_name}</h1>
                        {profile.city && (
                            <p className="profile-location"><MapPin size={16} aria-hidden="true" />{profile.city}</p>
                        )}
                        <p className="profile-joined"><CalendarDays size={16} aria-hidden="true" />Member since {formatDate(profile.joined_at)}</p>
                    </div>
                    {own && (
                        <Link className="profile-edit-link" to="/my-profile/edit">
                            <Pencil size={16} aria-hidden="true" />
                            Edit profile
                        </Link>
                    )}
                    {!own && localStorage.getItem("accessToken") && (
                        <Link className="profile-edit-link" to={`/submit-report?reported_user_id=${profile.id}`}>
                            Report member
                        </Link>
                    )}
                </section>

                {profile.bio && (
                    <section className="profile-panel">
                        <h2>About</h2>
                        <p className="profile-bio">{profile.bio}</p>
                    </section>
                )}

                {own && (
                    <>
                        <section className="profile-panel">
                            <div className="profile-section-heading">
                                <div>
                                    <p className="profile-eyebrow">Account details</p>
                                    <h2>Private information</h2>
                                </div>
                            </div>
                            <dl className="profile-details">
                                <div><dt>Email</dt><dd>{profile.email}</dd></div>
                                <div><dt>Phone</dt><dd>{profile.phone_number || "Not provided"}</dd></div>
                                <div><dt>Location</dt><dd>{profile.location || "Not provided"}</dd></div>
                            </dl>
                        </section>
                        <section className="profile-panel">
                            <div className="profile-section-heading">
                                <div>
                                    <p className="profile-eyebrow">Your activity</p>
                                    <h2>Lending and borrowing</h2>
                                </div>
                            </div>
                            <div className="profile-stat-grid">
                                <div><span>Resources listed</span><strong>{profile.listed_resources_count}</strong></div>
                                <div><span>Requests received</span><strong>{activity.lending.request_count}</strong></div>
                                <div><span>Active lending</span><strong>{activity.lending.active_count}</strong></div>
                                <div><span>Completed lending</span><strong>{activity.lending.completed_count}</strong></div>
                                <div><span>Requests made</span><strong>{activity.borrowing.request_count}</strong></div>
                                <div><span>Active borrowing</span><strong>{activity.borrowing.active_count}</strong></div>
                                <div><span>Completed borrowing</span><strong>{activity.borrowing.completed_count}</strong></div>
                            </div>
                        </section>
                    </>
                )}

                <section className="profile-panel">
                    <div className="profile-section-heading">
                        <div>
                            <p className="profile-eyebrow">{own ? "Your listings" : "Shared with the community"}</p>
                            <h2>{own ? "Listed resources" : "Available resources"}</h2>
                        </div>
                        {own && <Link className="profile-text-link" to="/my-resources">Manage listings</Link>}
                    </div>
                    <ResourceList
                        resources={profile.listed_resources}
                        emptyMessage={own ? "You have not listed any resources yet." : "This member has no available listings right now."}
                    />
                </section>
                <ProfileReviewsSection userId={profile.id} />
            </main>
        </>
    );
}

export function MyProfilePage() {
    const [profile, setProfile] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        api.get("/api/profile/")
            .then(({ data }) => {
                if (current) setProfile(data);
            })
            .catch((requestError) => {
                if (current) setError(getErrorMessage(requestError));
            });
        return () => {
            current = false;
        };
    }, []);

    if (error) {
        return <div className="profile-page"><ProfileTopbar /><main id="main-content" tabIndex={-1}><p className="profile-message error" role="alert">{error}</p></main></div>;
    }
    if (!profile) {
        return <div className="profile-page"><ProfileTopbar /><main id="main-content" tabIndex={-1}><LoadingState label="Loading your profile…" /></main></div>;
    }
    return <div className="profile-page"><ProfilePage profile={profile} own /></div>;
}

export function EditProfilePage() {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [picture, setPicture] = useState(null);
    const [removePicture, setRemovePicture] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [previewUrl, setPreviewUrl] = useState("");
    const previewObjectUrl = useRef("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let current = true;
        api.get("/api/profile/")
            .then(({ data }) => {
                if (!current) return;
                setProfile(data);
                setForm({
                    full_name: data.full_name || "",
                    email: data.email || "",
                    phone_number: data.phone_number || "",
                    bio: data.bio || "",
                    city: data.city || "",
                    location: data.location || "",
                });
                setPreviewUrl(imageUrl(data.profile_picture));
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
    }, []);

    useEffect(() => () => {
        if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    }, []);

    function clearPicturePreview() {
        if (previewObjectUrl.current) {
            URL.revokeObjectURL(previewObjectUrl.current);
            previewObjectUrl.current = "";
        }
    }

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        if (fieldErrors[name]) setFieldErrors((current) => ({ ...current, [name]: "" }));
        setNotice("");
    }

    function selectPicture(event) {
        const file = event.target.files?.[0];
        setError("");
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError("Choose a JPEG, PNG, or WebP image.");
            event.target.value = "";
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError("Profile pictures must be 5 MB or smaller.");
            event.target.value = "";
            return;
        }
        clearPicturePreview();
        setPicture(file);
        previewObjectUrl.current = URL.createObjectURL(file);
        setPreviewUrl(previewObjectUrl.current);
        setRemovePicture(false);
        setNotice("");
    }

    const emailChanged = Boolean(
        profile && profile.email?.trim().toLowerCase() !== form.email.trim().toLowerCase()
    );

    async function submit(event) {
        event.preventDefault();
        setError("");
        setNotice("");
        const nextErrors = {};
        if (!form.full_name.trim()) nextErrors.full_name = "Enter your full name.";
        const trimmedEmail = form.email.trim();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            nextErrors.email = "Enter a valid email address.";
        }
        if (emailChanged && !currentPassword) {
            nextErrors.current_password = "Enter your current password to change your email.";
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            const firstKey = ["full_name", "email", "current_password"].find((key) => nextErrors[key]);
            if (firstKey) document.getElementById(`profile-field-${firstKey}`)?.focus();
            return;
        }
        setFieldErrors({});
        setBusy(true);
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => payload.append(key, value));
        if (emailChanged) payload.append("current_password", currentPassword);
        if (picture) payload.append("profile_picture", picture);
        if (removePicture) payload.append("remove_profile_picture", "true");
        try {
            const { data } = await api.patch("/api/profile/update/", payload);
            setProfile(data);
            setForm({
                full_name: data.full_name || "",
                email: data.email || "",
                phone_number: data.phone_number || "",
                bio: data.bio || "",
                city: data.city || "",
                location: data.location || "",
            });
            setCurrentPassword("");
            clearPicturePreview();
            setPicture(null);
            setRemovePicture(false);
            setPreviewUrl(imageUrl(data.profile_picture));
            setNotice(emailChanged
                ? "Your profile has been updated. You can use your new email address the next time you log in."
                : "Your profile has been updated.");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setBusy(false);
        }
    }

    if (loading) {
        return <div className="profile-page"><ProfileTopbar backTo="/my-profile" backLabel="My profile" /><main id="main-content" tabIndex={-1}><LoadingState label="Loading your profile…" /></main></div>;
    }
    if (!profile) {
        return <div className="profile-page"><ProfileTopbar backTo="/my-profile" backLabel="My profile" /><main id="main-content" tabIndex={-1}><p className="profile-message error" role="alert">{error || "Unable to load your profile."}</p></main></div>;
    }

    return (
        <div className="profile-page">
            <ProfileTopbar backTo="/my-profile" backLabel="My profile" />
            <main className="profile-content edit-profile-content" id="main-content" tabIndex={-1}>
                <header className="profile-page-heading">
                    <p className="profile-eyebrow">Account settings</p>
                    <h1>Edit your profile</h1>
                    <p>Help neighbors know who they are sharing with. Your email, phone, and location stay private.</p>
                </header>
                <form className="profile-panel profile-form" onSubmit={submit} noValidate>
                    {error && <p className="profile-message error" role="alert">{error}</p>}
                    {notice && <p className="profile-message success" role="status">{notice}</p>}
                    <div className="profile-picture-editor">
                        {previewUrl ? (
                            <img className="profile-avatar large" src={previewUrl} alt="Profile picture preview" />
                        ) : (
                            <div className="profile-avatar profile-avatar-placeholder large" aria-hidden="true">
                                {form.full_name.trim().charAt(0).toUpperCase() || <UserRound size={42} />}
                            </div>
                        )}
                        <div>
                            <label className="profile-picture-button">
                                <Camera size={17} aria-hidden="true" />
                                Change picture
                                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPicture} />
                            </label>
                            <p>JPEG, PNG, or WebP · up to 5 MB</p>
                            {profile.profile_picture && !removePicture && (
                                <button
                                    className="profile-remove-picture"
                                    type="button"
                                    onClick={() => {
                                        clearPicturePreview();
                                        setPicture(null);
                                        setRemovePicture(true);
                                        setPreviewUrl("");
                                    }}
                                >
                                    Remove current picture
                                </button>
                            )}
                            {removePicture && (
                                <button className="profile-remove-picture" type="button" onClick={() => {
                                    clearPicturePreview();
                                    setPicture(null);
                                    setRemovePicture(false);
                                    setPreviewUrl(imageUrl(profile.profile_picture));
                                }}>
                                    Keep current picture
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="profile-form-grid">
                        <label htmlFor="profile-field-full_name">
                            Full name
                            <input
                                id="profile-field-full_name"
                                name="full_name"
                                value={form.full_name}
                                onChange={updateField}
                                maxLength="150"
                                autoComplete="name"
                                required
                                aria-invalid={Boolean(fieldErrors.full_name) || undefined}
                                aria-describedby={fieldErrors.full_name ? "profile-error-full_name" : undefined}
                            />
                            {fieldErrors.full_name && <p id="profile-error-full_name" className="field-error" role="alert">{fieldErrors.full_name}</p>}
                        </label>
                        <label htmlFor="profile-field-email">
                            Email
                            <input
                                id="profile-field-email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={updateField}
                                maxLength="150"
                                autoComplete="email"
                                required
                                aria-invalid={Boolean(fieldErrors.email) || undefined}
                                aria-describedby={fieldErrors.email ? "profile-error-email" : undefined}
                            />
                            {fieldErrors.email && <p id="profile-error-email" className="field-error" role="alert">{fieldErrors.email}</p>}
                        </label>
                        {emailChanged && (
                            <label htmlFor="profile-field-current_password">
                                Current password <span id="profile-password-req">Required to change email</span>
                                <input
                                    id="profile-field-current_password"
                                    name="current_password"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(event) => {
                                        setCurrentPassword(event.target.value);
                                        if (fieldErrors.current_password) setFieldErrors((prev) => ({ ...prev, current_password: "" }));
                                    }}
                                    autoComplete="current-password"
                                    required
                                    aria-invalid={Boolean(fieldErrors.current_password) || undefined}
                                    aria-describedby={fieldErrors.current_password ? "profile-error-current_password profile-password-req" : "profile-password-req"}
                                />
                                {fieldErrors.current_password && <p id="profile-error-current_password" className="field-error" role="alert">{fieldErrors.current_password}</p>}
                            </label>
                        )}
                        <label htmlFor="profile-field-phone_number">
                            Phone number <span>Private</span>
                            <input id="profile-field-phone_number" name="phone_number" type="tel" value={form.phone_number} onChange={updateField} maxLength="32" autoComplete="tel" />
                        </label>
                        <label htmlFor="profile-field-city">
                            City
                            <input id="profile-field-city" name="city" value={form.city} onChange={updateField} maxLength="100" autoComplete="address-level2" />
                        </label>
                        <label className="profile-form-wide" htmlFor="profile-field-location">
                            Location <span>Private to your account</span>
                            <input id="profile-field-location" name="location" value={form.location} onChange={updateField} maxLength="180" autoComplete="street-address" />
                        </label>
                        <label className="profile-form-wide" htmlFor="profile-field-bio">
                            Short bio
                            <textarea id="profile-field-bio" name="bio" value={form.bio} onChange={updateField} maxLength="500" rows="4" aria-describedby="profile-bio-count" />
                            <small id="profile-bio-count">{form.bio.length}/500 characters</small>
                        </label>
                    </div>
                    <div className="profile-form-actions">
                        <button className="profile-primary-button" type="submit" disabled={busy}>
                            {busy ? "Saving…" : "Save changes"}
                        </button>
                        <button className="profile-secondary-button" type="button" onClick={() => navigate("/my-profile")} disabled={busy}>
                            Cancel
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}

export function PublicUserProfilePage() {
    const { id } = useParams();
    const [result, setResult] = useState({ id: null, profile: null, error: "" });

    useEffect(() => {
        let current = true;
        api.get(`/api/users/${id}/`)
            .then(({ data }) => {
                if (current) {
                    setResult({ id, profile: data, error: "" });
                    if (data?.full_name) document.title = `${data.full_name} — Lendora`;
                }
            })
            .catch((requestError) => {
                if (current) setResult({ id, profile: null, error: getErrorMessage(requestError) });
            });
        return () => {
            current = false;
        };
    }, [id]);

    if (result.id !== id) {
        return <div className="profile-page"><ProfileTopbar /><main id="main-content" tabIndex={-1}><LoadingState label="Loading member profile…" /></main></div>;
    }
    if (result.error || !result.profile) {
        return <div className="profile-page"><ProfileTopbar /><main id="main-content" tabIndex={-1}><p className="profile-message error" role="alert">{result.error || "This profile could not be found."}</p></main></div>;
    }
    return <div className="profile-page"><ProfilePage profile={result.profile} /></div>;
}
