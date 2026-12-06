import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import netLogo from "../assets/netflix.png";
import useAuth from "./useAuth";

function Navbar() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const isHome = location.pathname === "/home";

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleSignOut() {
    setMenuOpen(false);
    try {
      await signOut();
      navigate("/login");
    } catch {
      navigate("/profile");
    }
  }

  return (
    <header className={`topbar home-topbar${isHome && !scrolled ? " is-top" : ""}${scrolled ? " is-scrolled" : ""}`}>
      <div className="home-navigation">
        <Link to="/home" className="home-navigation-logo" aria-label="Netflix home">
          <img src={netLogo} alt="Netflix" />
        </Link>

        <nav className="home-navigation-links" aria-label="Main navigation">
          <NavLink to="/home" end className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Home</NavLink>
          <NavLink to="/tv-shows" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Shows</NavLink>
          <NavLink to="/movies" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Movies</NavLink>
          <NavLink to="/games" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Games</NavLink>
          <NavLink to="/trending" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>New &amp; Popular</NavLink>
          <NavLink to="/playlist" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>My Netflix</NavLink>
          <NavLink to="/shuffle" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Surprise Me</NavLink>
          <NavLink to="/search" className={({ isActive }) => `home-navigation-link${isActive ? " active" : ""}`}>Browse by Languages</NavLink>
        </nav>

        <div className="home-navigation-actions">
          <Link to="/search" className="home-nav-icon-btn" aria-label="Search" title="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </Link>

          <Link to="/children" className="home-nav-kids" title="Children">
            <span className="home-nav-kids-badge" aria-hidden="true">kids</span>
            <span className="home-nav-kids-label">Children</span>
          </Link>

          {user ? (
            <div className="home-nav-profile-wrap" ref={menuRef}>
              <button
                type="button"
                className="home-nav-profile-btn"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Profile menu"
              >
                <span className="home-nav-avatar" aria-hidden="true">
                  {(user.username || user.email || "U").slice(0, 1).toUpperCase()}
                </span>
                <span className={`home-nav-caret${menuOpen ? " open" : ""}`} aria-hidden="true">▾</span>
              </button>
              {menuOpen && (
                <div className="home-nav-dropdown" role="menu">
                  <Link to="/profile" role="menuitem" onClick={() => setMenuOpen(false)}>Manage Profiles</Link>
                  <Link to="/profile?section=account" role="menuitem" onClick={() => setMenuOpen(false)}>Account</Link>
                  <Link to="/membership" role="menuitem" onClick={() => setMenuOpen(false)}>Membership</Link>
                  <button type="button" role="menuitem" onClick={handleSignOut}>Sign out of Netflix</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="home-navigation-signin">Sign In</Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
