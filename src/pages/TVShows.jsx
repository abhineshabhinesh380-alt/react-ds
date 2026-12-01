import { useMemo } from "react";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function TVShows() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const shows = useMemo(
    () => movies.filter((movie) => movie.type === "tv").sort((a, b) => Number(b.year || 0) - Number(a.year || 0)),
    [movies]
  );

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SERIES AND EPISODIC STORIES</p>
          <h2>TV Shows</h2>
        </div>
      </div>
      {loading && <p className="catalog-state" role="status">Loading TV shows…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && shows.length === 0 && <p className="catalog-state">No TV shows are available yet.</p>}
      {!loading && !error && shows.length > 0 && (
        <div className="movie-grid">
          {shows.map((movie) => (
            <MoveCard key={movie.id} movie={movie} inPlaylist={playlist.includes(movie.id)} onTogglePlaylist={togglePlaylist} />
          ))}
        </div>
      )}
    </section>
  );
}

export default TVShows;
