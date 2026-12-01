import { NavLink, useNavigate } from "react-router-dom";
import "./sidebar.css";

const links = [
  { to: "/home", label: "Home", icon: "⌂" },
  { to: "/search", label: "Search", icon: "⌕" },
  { to: "/movies", label: "Movies", icon: "▤" },
  { to: "/tv-shows", label: "TV Shows", icon: "▣" },
  { to: "/trending", label: "Trending", icon: "↗" },
  { to: "/playlist", label: "My Playlist", icon: "＋" },
  { to: "/profile", label: "Profile", icon: "◉" },
  { to: "/shuffle", label: "Shuffle", icon: "⤨" },
];

function Sidebar() {
  const navigate = useNavigate();

  function signOut() {
    localStorage.removeItem("netflix_user");
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <NavLink to="/home" className="sidebar-brand" aria-label="Netflix home">
        <span>N</span>
      </NavLink>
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
      <button type="button" className="sidebar-link sidebar-signout" onClick={signOut} title="Sign out">
        <span className="sidebar-icon" aria-hidden="true">↪</span>
        <span className="sidebar-label">Sign out</span>
      </button>
    </aside>
  );
}

export default Sidebar;
