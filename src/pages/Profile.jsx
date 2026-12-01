import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useCatalog from "../components/useCatalog";
import "./home.css";

const PROFILE_PHOTO_MAX_SIZE = 1024 * 1024;

function readUser() {
  try {
    const user = JSON.parse(localStorage.getItem("netflix_user") || "null");
    return user && typeof user === "object" ? user : null;
  } catch {
    return null;
  }
}

function getProfilePhotoKey(user) {
  const identity = user?.id || user?.email || "guest";
  return `netflix_profile_photo:${encodeURIComponent(identity)}`;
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

function Profile() {
  const [user] = useState(readUser);
  const photoKey = getProfilePhotoKey(user);
  const [profilePhoto, setProfilePhoto] = useState(() => readProfilePhoto(photoKey));
  const [photoError, setPhotoError] = useState("");
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const { movies, playlist } = useCatalog();
  const navigate = useNavigate();
  const avatarOptions = movies.filter((movie) => movie.poster || movie.backdrop).slice(0, 8);

  function saveProfilePhoto(source) {
    try {
      localStorage.setItem(photoKey, source);
      setProfilePhoto(source);
      setPhotoError("");
      setShowAvatarPicker(false);
    } catch {
      setPhotoError("Your browser could not save this photo.");
    }
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > PROFILE_PHOTO_MAX_SIZE) {
      setPhotoError("Profile photos must be 1 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPhotoError("The selected image could not be read.");
        return;
      }
      saveProfilePhoto(reader.result);
    };
    reader.onerror = () => setPhotoError("The selected image could not be read.");
    reader.readAsDataURL(file);
  }

  function removeProfilePhoto() {
    try {
      localStorage.removeItem(photoKey);
      setProfilePhoto("");
      setPhotoError("");
    } catch {
      setPhotoError("Your browser could not remove this photo.");
    }
  }

  function signOut() {
    try {
      localStorage.removeItem("netflix_user");
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <section className="content-page profile-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT & PREFERENCES</p>
          <h2>My Profile</h2>
        </div>
      </div>
      <div className="profile-dashboard">
        <section className={`profile-card${user ? "" : " profile-guest-card"}`}>
          <div className="profile-avatar-column">
            <div className="profile-avatar">
              {profilePhoto ? (
                <img src={profilePhoto} alt={`${user?.username || "Guest"} profile`} />
              ) : (
                <span aria-hidden="true">{(user?.username || user?.email || "G").charAt(0).toUpperCase()}</span>
              )}
            </div>
            <label className="profile-photo-picker">
              <span>{profilePhoto ? "Change photo" : "Add photo"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                aria-label="Choose a profile photo"
              />
            </label>
            <button
              type="button"
              className="profile-photo-remove"
              onClick={() => setShowAvatarPicker((visible) => !visible)}
              aria-expanded={showAvatarPicker}
            >
              {showAvatarPicker ? "Close avatars" : "Movie avatars"}
            </button>
            {profilePhoto && (
              <button type="button" className="profile-photo-remove" onClick={removeProfilePhoto}>
                Remove photo
              </button>
            )}
          </div>
          <div className="profile-details">
            <span className="profile-status">{user ? "MEMBER PROFILE" : "GUEST PROFILE"}</span>
            <h3>{user ? user.username || "Netflix member" : "You are browsing as a guest"}</h3>
            {user?.email && <p className="profile-email">{user.email}</p>}
            <p className="profile-description">
              {user
                ? "Your profile and saved titles are ready whenever you are."
                : "Sign in or create an account to connect your profile."}
            </p>
            <div className="featured-actions">
              {user ? (
                <>
                  <Link to="/playlist" className="secondary-button">View My Playlist</Link>
                  <button type="button" className="primary-button" onClick={signOut}>Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="primary-button">Sign in</Link>
                  <Link to="/signup" className="secondary-button">Create account</Link>
                </>
              )}
            </div>
          </div>
        </section>
        {photoError && <p className="profile-photo-error" role="alert">{photoError}</p>}
        {showAvatarPicker && (
          <section className="profile-avatar-gallery" aria-label="Choose a movie avatar">
            <div className="profile-avatar-gallery-heading">
              <div>
                <span className="eyebrow">FROM YOUR LIBRARY</span>
                <h3>Choose a movie avatar</h3>
              </div>
              <p>Pick a poster from your MongoDB movie catalog.</p>
            </div>
            {avatarOptions.length ? (
              <div className="profile-avatar-options">
                {avatarOptions.map((movie) => {
                  const image = movie.poster || movie.backdrop;
                  return (
                    <button
                      key={movie.id}
                      type="button"
                      className={`profile-avatar-option${profilePhoto === image ? " selected" : ""}`}
                      onClick={() => saveProfilePhoto(image)}
                      aria-label={`Use ${movie.title} as your avatar`}
                      aria-pressed={profilePhoto === image}
                    >
                      <img src={image} alt="" loading="lazy" />
                      <span>{movie.title}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="profile-photo-error">No movie posters are available for avatars yet.</p>
            )}
          </section>
        )}
        <div className="profile-summary-grid">
          <Link to="/playlist" className="profile-summary-card">
            <span className="eyebrow">MY LIST</span>
            <strong>{playlist.length}</strong>
            <span className="profile-summary-copy">
              {playlist.length === 1 ? "saved title" : "saved titles"}
            </span>
            <span className="profile-summary-link">Open My Playlist <span aria-hidden="true">→</span></span>
          </Link>
          <article className="profile-summary-card profile-account-summary">
            <span className="eyebrow">PROFILE STATUS</span>
            <strong>{user ? "Connected" : "Guest"}</strong>
            <span className="profile-summary-copy">
              {user ? user.email || "Signed in to your account" : "Browsing without an account"}
            </span>
          </article>
        </div>
      </div>
    </section>
  );
}

export default Profile;
