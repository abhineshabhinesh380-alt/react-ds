import { Link, NavLink } from "react-router-dom";
import { useState } from "react";
import useAuth from "./useAuth";
import "./sidebar.css";

const links = [
  { to: "/search", label: "Search", icon: "⌕" },
  { to: "/home", label: "Home", icon: "⌂" },
  { to: "/tv-shows", label: "TV Shows", icon: "▣" },
  { to: "/movies", label: "Movies", icon: "▤" },
  { to: "/games", label: "Games", icon: "🎮" },
  { to: "/trending", label: "New & Popular", icon: "↗" },
  { to: "/playlist", label: "My List", icon: "＋" },
  { to: "/shuffle", label: "Surprise Me", icon: "⤨" },
];

function Sidebar() {
  const { user, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState("");

  async function handleSignOut() {
    setSignOutError("");
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error.response?.data?.message || "Could not sign out. Try again.");
    }
  }

  return (
    <>
      <aside className="sidebar" aria-label="Main navigation">
        <nav className="sidebar-links">
          {links.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              title={label}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            >
              <span className="sidebar-icon" aria-hidden="true">{icon}</span>
              <span className="sidebar-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-actions">
          {user ? (
            <>
              <Link to="/profile?section=account" className="sidebar-action-link" aria-label="Account settings">
                <span className="sidebar-icon" aria-hidden="true">⚙</span>
                <span className="sidebar-label">Account</span>
              </Link>
              <button type="button" className="sidebar-signout" onClick={handleSignOut}>Sign out</button>
            </>
          ) : (
            <Link to="/login" className="sidebar-signin">Sign in</Link>
          )}
        </div>
      </aside>
      {signOutError && <p className="sidebar-error" role="alert">{signOutError}</p>}
    </>
  );
}

export default Sidebar;
