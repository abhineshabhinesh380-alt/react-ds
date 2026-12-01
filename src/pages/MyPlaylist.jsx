import { useMemo } from "react";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function MyPlaylist() {
  const { movies, loading, error, reloadMovies, playlist, playlistError, togglePlaylist } = useCatalog();
  const savedMovies = useMemo(
    () => playlist.map((id) => movies.find((movie) => movie.id === id)).filter(Boolean),
    [movies, playlist]
  );

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR SAVED TITLES</p>
          <h2>My Playlist</h2>
        </div>
      </div>
      {playlistError && <p className="inline-error" role="alert">{playlistError}</p>}
      {loading && <p className="catalog-state" role="status">Loading your playlist…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && savedMovies.length === 0 && (
        <p className="catalog-state">Your playlist is empty. Add a title with the + button.</p>
      )}
      {!loading && !error && savedMovies.length > 0 && (
        <div className="movie-grid">
          {savedMovies.map((movie) => (
            <MoveCard key={movie.id} movie={movie} inPlaylist onTogglePlaylist={togglePlaylist} />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyPlaylist;
