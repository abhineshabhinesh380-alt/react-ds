import { useMemo, useState } from "react";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function Trending() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const [sortBy, setSortBy] = useState("popularity");
  const trending = useMemo(
    () =>
      movies
        .filter((movie) => movie.isTrending)
        .sort((a, b) =>
          sortBy === "year"
            ? Number(b.year || 0) - Number(a.year || 0)
            : Number(b.popularity || b.score || parseFloat(b.rating) || 0) -
              Number(a.popularity || a.score || parseFloat(a.rating) || 0)
        ),
    [movies, sortBy]
  );

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">WHAT EVERYONE IS WATCHING</p>
          <h2>Trending Now</h2>
        </div>
        <label className="sort-control">
          Sort by
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="popularity">Popularity</option>
            <option value="year">Latest year</option>
          </select>
        </label>
      </div>
      {loading && <p className="catalog-state" role="status">Loading trending titles…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && trending.length === 0 && <p className="catalog-state">No trending titles have been marked in the database.</p>}
      {!loading && !error && trending.length > 0 && (
        <div className="movie-grid">
          {trending.slice(0, 4).map((movie) => (
            <MoveCard key={movie.id} movie={movie} inPlaylist={playlist.includes(movie.id)} onTogglePlaylist={togglePlaylist} />
          ))}
        </div>
      )}
    </section>
  );
}

export default Trending;
