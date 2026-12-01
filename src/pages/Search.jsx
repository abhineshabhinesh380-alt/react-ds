import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function Search() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return movies;
    return movies.filter(
      (movie) =>
        movie.title.toLowerCase().includes(term) ||
        String(movie.genre || "").toLowerCase().includes(term) ||
        String(movie.description || "").toLowerCase().includes(term)
    );
  }, [movies, query]);

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">FIND YOUR NEXT WATCH</p>
          <h2>{query.trim() ? "Search Results" : "Browse Titles"}</h2>
        </div>
        <input
          className="catalog-search"
          type="search"
          value={query}
          placeholder="Search by title or genre"
          aria-label="Search by title or genre"
          onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })}
        />
      </div>

      {loading && <p className="catalog-state" role="status">Loading titles…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && !query.trim() && results.length > 0 && (
        <p className="catalog-state">Browse all titles from your movie library, or search by title, genre, or description.</p>
      )}
      {!loading && !error && !query.trim() && results.length === 0 && (
        <p className="catalog-state">No titles are available in the backend movie library yet.</p>
      )}
      {!loading && !error && query.trim() && results.length === 0 && (
        <p className="catalog-state">No movies found for “{query}”. Try another title, genre, or description.</p>
      )}
      {!loading && !error && results.length > 0 && (
        <div className="movie-grid">
          {results.map((movie) => (
            <MoveCard
              key={movie.id}
              movie={movie}
              inPlaylist={playlist.includes(movie.id)}
              onTogglePlaylist={togglePlaylist}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Search;
