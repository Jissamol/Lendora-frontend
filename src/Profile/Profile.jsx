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
        <header className="profile-topbar">
            <Link to="/" className="profile-brand">
                <span className="profile-brand-mark" aria-hidden="true">L</span>
                Lendora
            </Link>
            <Link className="profile-back-link" to={backTo}>
                <ArrowLeft size={16} aria-hidden="true" />
                {backLabel}
            </Link>
        </header>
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
            <div className="profile-content">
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
                                <article><span>Resources listed</span><strong>{profile.listed_resources_count}</strong></article>
                                <article><span>Requests received</span><strong>{activity.lending.request_count}</strong></article>
                                <article><span>Active lending</span><strong>{activity.lending.active_count}</strong></article>
                                <article><span>Completed lending</span><strong>{activity.lending.completed_count}</strong></article>
                                <article><span>Requests made</span><strong>{activity.borrowing.request_count}</strong></article>
                                <article><span>Active borrowing</span><strong>{activity.borrowing.active_count}</strong></article>
                                <article><span>Completed borrowing</span><strong>{activity.borrowing.completed_count}</strong></article>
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
            </div>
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
        return <main className="profile-page"><ProfileTopbar /><p className="profile-message error" role="alert">{error}</p></main>;
    }
    if (!profile) {
        return <main className="profile-page"><ProfileTopbar /><LoadingState label="Loading your profile…" /></main>;
    }
    return <main className="profile-page"><ProfilePage profile={profile} own /></main>;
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
        setBusy(true);
        setError("");
        setNotice("");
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
        return <main className="profile-page"><ProfileTopbar backTo="/my-profile" backLabel="My profile" /><LoadingState label="Loading your profile…" /></main>;
    }
    if (!profile) {
        return <main className="profile-page"><ProfileTopbar backTo="/my-profile" backLabel="My profile" /><p className="profile-message error" role="alert">{error || "Unable to load your profile."}</p></main>;
    }

    return (
        <main className="profile-page">
            <ProfileTopbar backTo="/my-profile" backLabel="My profile" />
            <div className="profile-content edit-profile-content">
                <header className="profile-page-heading">
                    <p className="profile-eyebrow">Account settings</p>
                    <h1>Edit your profile</h1>
                    <p>Help neighbors know who they are sharing with. Your email, phone, and location stay private.</p>
                </header>
                <form className="profile-panel profile-form" onSubmit={submit}>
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
                        <label>
                            Full name
                            <input name="full_name" value={form.full_name} onChange={updateField} maxLength="150" autoComplete="name" required />
                        </label>
                        <label>
                            Email
                            <input name="email" type="email" value={form.email} onChange={updateField} maxLength="150" autoComplete="email" required />
                        </label>
                        {emailChanged && (
                            <label>
                                Current password <span>Required to change email</span>
                                <input
                                    name="current_password"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(event) => setCurrentPassword(event.target.value)}
                                    autoComplete="current-password"
                                    required
                                />
                            </label>
                        )}
                        <label>
                            Phone number <span>Private</span>
                            <input name="phone_number" type="tel" value={form.phone_number} onChange={updateField} maxLength="32" autoComplete="tel" />
                        </label>
                        <label>
                            City
                            <input name="city" value={form.city} onChange={updateField} maxLength="100" autoComplete="address-level2" />
                        </label>
                        <label className="profile-form-wide">
                            Location <span>Private to your account</span>
                            <input name="location" value={form.location} onChange={updateField} maxLength="180" autoComplete="street-address" />
                        </label>
                        <label className="profile-form-wide">
                            Short bio
                            <textarea name="bio" value={form.bio} onChange={updateField} maxLength="500" rows="4" />
                            <small>{form.bio.length}/500 characters</small>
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
            </div>
        </main>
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
        return <main className="profile-page"><ProfileTopbar /><LoadingState label="Loading member profile…" /></main>;
    }
    if (result.error || !result.profile) {
        return <main className="profile-page"><ProfileTopbar /><p className="profile-message error" role="alert">{result.error || "This profile could not be found."}</p></main>;
    }
    return <main className="profile-page"><ProfilePage profile={result.profile} /></main>;
}
