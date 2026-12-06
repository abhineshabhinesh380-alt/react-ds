import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";
import netLogo from "../assets/netflix.png";
import useAuth from "../components/useAuth";
import useCatalog from "../components/useCatalog";
import AccountSettings from "./AccountSettings";
import "./home.css";

const PROFILE_PHOTO_MAX_SIZE = 1024 * 1024;
const LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Malayalam", "Kannada"];
const RATINGS = ["All", "7+", "13+", "16+", "18+"];

function getProfilePhotoKey(user, profileId) {
  return `stream_profile_photo:${encodeURIComponent(user?.id || "guest")}:${profileId || "default"}`;
}

function readProfilePhoto(key) {
  try {
    const savedPhoto = localStorage.getItem(key) || "";
    if (/^data:image\/(?:jpeg|png|webp);base64,/i.test(savedPhoto)) return savedPhoto;
    const url = new URL(savedPhoto);
    return ["http:", "https:"].includes(url.protocol) ? savedPhoto : "";
  } catch {
    return "";
  }
}

function getLegacyProfilePhoto(user) {
  const identity = user?.id || user?.email || "guest";
  return readProfilePhoto(`netflix_profile_photo:${encodeURIComponent(identity)}`);
}

function ProfileEditor({ profile, user, movies, reloadProfiles }) {
  const [form, setForm] = useState(() => ({
    name: profile.name || "",
    language: profile.language || "English",
    maturityRating: profile.maturityRating || "All",
    isKids: Boolean(profile.isKids),
    autoplayNext: profile.autoplayNext !== false,
    autoplayPreviews: profile.autoplayPreviews !== false,
  }));
  const [avatar, setAvatar] = useState(
    profile.avatar ||
    readProfilePhoto(getProfilePhotoKey(user, profile._id)) ||
    getLegacyProfilePhoto(user)
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const avatarOptions = useMemo(
    () => movies.filter((movie) => movie.poster || movie.backdrop).slice(0, 10),
    [movies]
  );

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.patch(`/api/profiles/${profile._id}`, { ...form, avatar });
      await reloadProfiles();
      setNotice("Profile changes saved.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseAvatar(source) {
    setError("");
    try {
      await api.patch(`/api/profiles/${profile._id}`, { avatar: source });
      setAvatar(source);
      setShowAvatarPicker(false);
      try {
        localStorage.setItem(getProfilePhotoKey(user, profile._id), source);
      } catch {
        setError("The profile was saved, but this browser could not cache the avatar.");
      }
      await reloadProfiles();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save this avatar.");
    }
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > PROFILE_PHOTO_MAX_SIZE) {
      setError("Profile photos must be 1 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") chooseAvatar(reader.result);
      else setError("The selected image could not be read.");
    };
    reader.onerror = () => setError("The selected image could not be read.");
    reader.readAsDataURL(file);
  }

  return (
    <form className="profile-management-card profile-edit-form" onSubmit={saveProfile}>
      <div className="profile-edit-heading">
        <div>
          <span className="eyebrow">PROFILE SETTINGS</span>
          <h3>Edit {profile.name}</h3>
        </div>
        <div className="profile-edit-avatar">
          {avatar
            ? <img src={avatar} alt={`${profile.name} avatar`} />
            : <span>{profile.name.slice(0, 1).toUpperCase()}</span>}
        </div>
      </div>
      <div className="profile-avatar-actions">
        <label className="profile-photo-picker">
          <span>Upload avatar</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
        </label>
        <button type="button" className="profile-photo-remove" onClick={() => chooseAvatar("")}>Remove avatar</button>
        <button type="button" className="profile-photo-remove" onClick={() => setShowAvatarPicker((visible) => !visible)} aria-expanded={showAvatarPicker}>
          {showAvatarPicker ? "Close movie avatars" : "Choose movie avatar"}
        </button>
      </div>
      {showAvatarPicker && (
        <div className="profile-avatar-options" aria-label="Choose a movie avatar">
          {avatarOptions.map((movie) => {
            const image = movie.poster || movie.backdrop;
            return (
              <button type="button" className="profile-avatar-option" key={movie.id} onClick={() => chooseAvatar(image)}>
                <img src={image} alt="" loading="lazy" />
                <span>{movie.title}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="profile-settings-grid">
        <label className="account-field">
          Profile name
          <input value={form.name} onChange={(event) => updateField("name", event.target.value)} maxLength={40} required />
        </label>
        <label className="account-field">
          Language
          <select value={form.language} onChange={(event) => updateField("language", event.target.value)}>
            {LANGUAGES.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="account-field">
          Maturity rating
          <select value={form.maturityRating} onChange={(event) => updateField("maturityRating", event.target.value)}>
            {RATINGS.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="settings-toggle">
          <input type="checkbox" checked={form.isKids} onChange={(event) => updateField("isKids", event.target.checked)} />
          <span>Kids profile</span>
        </label>
        <label className="settings-toggle">
          <input type="checkbox" checked={form.autoplayNext} onChange={(event) => updateField("autoplayNext", event.target.checked)} />
          <span>Autoplay next episode</span>
        </label>
        <label className="settings-toggle">
          <input type="checkbox" checked={form.autoplayPreviews} onChange={(event) => updateField("autoplayPreviews", event.target.checked)} />
          <span>Autoplay previews</span>
        </label>
      </div>
      {error && <p className="login-error" role="alert">{error}</p>}
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      <button type="submit" className="primary-button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

function Profile() {
  const { user, signOut } = useAuth();
  const [searchParams] = useSearchParams();
  const {
    movies,
    playlist,
    profiles,
    activeProfileId,
    profileError,
    reloadProfiles,
    selectProfile,
  } = useCatalog();
  const navigate = useNavigate();
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileKids, setNewProfileKids] = useState(false);
  const [addingProfile, setAddingProfile] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const profile = profiles.find((item) => item._id === activeProfileId);
  const editingProfile = profiles.find((item) => item._id === editingProfileId) || profile;
  const showingAccountSettings = searchParams.get("section") === "account";
  const watchHistory = useMemo(
    () => (profile?.watchHistory || [])
      .map((item) => ({ ...item, movie: movies.find((movie) => movie.id === item.movieId) }))
      .filter((item) => item.movie)
      .slice(0, 8),
    [profile, movies]
  );

  async function addProfile(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/api/profiles", {
        name: newProfileName,
        isKids: newProfileKids,
        maturityRating: newProfileKids ? "7+" : "All",
      });
      localStorage.setItem("stream_active_profile", data._id);
      await reloadProfiles();
      setNewProfileName("");
      setNewProfileKids(false);
      setAddingProfile(false);
      setNotice("Profile added.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not add a profile.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProfile(target) {
    if (!window.confirm(`Delete the ${target.name} profile and its My List and viewing history?`)) return;
    setError("");
    setBusy(true);
    try {
      await api.delete(`/api/profiles/${target._id}`);
      if (target._id === activeProfileId) {
        const nextProfile = profiles.find((item) => item._id !== target._id);
        if (nextProfile) localStorage.setItem("stream_active_profile", nextProfile._id);
      }
      await reloadProfiles();
      setNotice("Profile deleted.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not delete the profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setError("");
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not sign out. Try again.");
    }
  }

  if (!user) {
    return (
      <main className="profiles-home-page">
        <Link to="/home" className="profiles-home-logo"><img src={netLogo} alt="Netflix" /></Link>
        <section className="profiles-home-content">
          <h1>Who's watching?</h1>
          <p>Sign in to manage your profiles and continue watching.</p>
          <Link to="/login" className="primary-button">Sign in</Link>
        </section>
      </main>
    );
  }

  if (showingAccountSettings) return <AccountSettings />;

  const hasKidsProfile = profiles.some((item) => item.isKids);

  return (
    <main className={`profiles-home-page${manageMode ? " manage-mode" : ""}`}>
      <header className="profiles-home-header">
        <Link to="/home" className="profiles-home-logo" aria-label="Netflix home">
          <img src={netLogo} alt="Netflix" />
        </Link>
        {manageMode && (
          <div className="profiles-header-actions">
            <Link to="/profile?section=account" className="profiles-account-link">Account</Link>
            <button type="button" className="profiles-signout-button" onClick={handleSignOut}>Sign out</button>
          </div>
        )}
      </header>

      <section className="profiles-home-content">
        <h1>{manageMode ? "Manage Profiles" : "Who's watching?"}</h1>
        <div className="profiles-home-grid">
          {profiles.map((item, index) => (
            <div className="profiles-home-item" key={item._id}>
              <button
                type="button"
                className="profiles-home-card"
                onClick={() => {
                  selectProfile(item._id);
                  if (manageMode) {
                    setEditingProfileId(item._id);
                  } else if (item.isKids) {
                    navigate("/children");
                  } else {
                    navigate("/home");
                  }
                }}
                aria-label={`${manageMode ? "Edit" : "Watch as"} ${item.name}${item.isKids ? ", Kids profile" : ""}`}
              >
                <span className={`profiles-home-avatar ${item.isKids ? "avatar-kids" : `avatar-${index % 5}`}`}>
                  {item.avatar ? (
                    <img src={item.avatar} alt="" />
                  ) : item.isKids ? (
                    <span className="profiles-kids-tile-word">kids</span>
                  ) : (
                    <svg className="profiles-smiley-svg" viewBox="0 0 100 100" aria-hidden="true">
                      <circle cx="32" cy="38" r="5.5" fill="#ffffff" />
                      <circle cx="68" cy="38" r="5.5" fill="#ffffff" />
                      <path d="M36 60 Q54 70 72 56" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
                    </svg>
                  )}
                  {manageMode && <span className="profiles-edit-icon" aria-hidden="true">✎</span>}
                </span>
                <span className="profiles-home-name">{item.name}</span>
              </button>
              {manageMode && profiles.length > 1 && (
                <button type="button" className="profiles-delete-button" onClick={() => deleteProfile(item)} aria-label={`Delete ${item.name} profile`} disabled={busy}>
                  Delete
                </button>
              )}
            </div>
          ))}
          {!hasKidsProfile && !manageMode && (
            <div className="profiles-home-item">
              <button
                type="button"
                className="profiles-home-card"
                onClick={() => navigate("/children")}
                aria-label="Watch as Kids profile"
              >
                <span className="profiles-home-avatar avatar-kids">
                  <span className="profiles-kids-tile-word">kids</span>
                </span>
                <span className="profiles-home-name">Kids</span>
              </button>
            </div>
          )}
          {profiles.length < 5 && (
            <div className="profiles-home-item">
              <button type="button" className="profiles-add-card" onClick={() => setAddingProfile((value) => !value)}>
                <span className="profiles-add-square" aria-hidden="true">+</span>
                <span className="profiles-home-name">Add Profile</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="profiles-manage-pill"
          onClick={() => setManageMode((value) => !value)}
        >
          <span aria-hidden="true">{manageMode ? "✓" : "✎"}</span>
          <span>{manageMode ? "Done" : "Manage Profiles"}</span>
        </button>

        {profileError && <p className="login-error account-message" role="alert">{profileError}</p>}
        {error && <p className="login-error account-message" role="alert">{error}</p>}
        {notice && <p className="auth-notice account-message" role="status">{notice}</p>}

        {addingProfile && (
          <form className="profile-management-card profile-create-form" onSubmit={addProfile}>
            <h3>Create a profile</h3>
            <label className="account-field">
              Profile name
              <input value={newProfileName} onChange={(event) => setNewProfileName(event.target.value)} maxLength={40} required />
            </label>
            <label className="settings-toggle">
              <input type="checkbox" checked={newProfileKids} onChange={(event) => setNewProfileKids(event.target.checked)} />
              <span>Kids profile</span>
            </label>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? "Creating…" : "Create profile"}</button>
          </form>
        )}

        {manageMode && editingProfile && (
          <div className="profile-manage-details">
            <ProfileEditor key={editingProfile._id} profile={editingProfile} user={user} movies={movies} reloadProfiles={reloadProfiles} />
            <div className="profile-management-links">
              <Link to="/membership">Membership & billing</Link>
              <Link to="/payment-methods">Payment methods</Link>
              <Link to="/playlist">My List ({playlist.length})</Link>
            </div>
            <section className="profile-management-card profile-history">
              <span className="eyebrow">KEEP WATCHING</span>
              <h3>Viewing history</h3>
              {watchHistory.length ? watchHistory.map((item) => (
                <Link to={`/movie/${item.movie.id}`} key={item.movieId}>
                  <span>{item.movie.title}</span>
                  <small>{Math.floor(item.progressSeconds / 60)} min watched</small>
                </Link>
              )) : <p>Your viewing history will appear here as you watch.</p>}
            </section>
          </div>
        )}
      </section>
    </main>
  );
}

export default Profile;
