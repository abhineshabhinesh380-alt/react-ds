import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

const pageTitles = {
  "/home": "Home",
  "/search": "Search",
  "/movies": "Movies",
  "/tv-shows": "TV Shows",
  "/trending": "Trending Now",
  "/playlist": "My Playlist",
  "/profile": "Profile",
  "/shuffle": "Surprise Me",
};

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const title = pageTitles[location.pathname] || "Browse";
  const isHome = location.pathname === "/home";

  return (
    <header className={`topbar${isHome ? " home-topbar" : ""}`}>
      <div>
        <span className="topbar-eyebrow">NETFLIX</span>
        <h1 className="topbar-title">{title}</h1>
      </div>
      {location.pathname !== "/search" && (
        <form
          className="topbar-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const term = query.trim();
            navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
          }}
        >
          <span aria-hidden="true">⌕</span>
          <input
            className="topbar-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles"
            aria-label="Search movies and TV shows"
          />
          <button type="submit" className="topbar-search-button" aria-label="Submit search">↵</button>
        </form>
      )}
      <Link to="/profile" className="topbar-profile" aria-label="Profile" title="Profile">
        <span aria-hidden="true">A</span>
      </Link>
    </header>
  );
}

export default Navbar;
