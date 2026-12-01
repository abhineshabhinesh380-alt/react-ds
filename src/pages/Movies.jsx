import { useMemo, useState } from "react";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function Movies() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const [genre, setGenre] = useState("all");
  const [sortBy, setSortBy] = useState("latest");
  const genres = useMemo(
    () => [...new Set(movies.filter((movie) => movie.type === "movie").map((movie) => movie.genre).filter(Boolean))].sort(),
    [movies]
  );
  const results = useMemo(() => {
    const list = movies.filter(
      (movie) => movie.type === "movie" && (genre === "all" || movie.genre === genre)
    );
    return list.sort((a, b) =>
      sortBy === "latest"
        ? Number(b.year || 0) - Number(a.year || 0)
        : a.title.localeCompare(b.title)
    );
  }, [movies, genre, sortBy]);

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">EXPLORE THE LIBRARY</p>
          <h2>Movies</h2>
        </div>
        <div className="catalog-filters">
          <label>
            Genre
            <select value={genre} onChange={(event) => setGenre(event.target.value)}>
              <option value="all">All genres</option>
              {genres.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            Sort
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="latest">Latest year</option>
              <option value="title">Title</option>
            </select>
          </label>
        </div>
      </div>
      {loading && <p className="catalog-state" role="status">Loading movies from MongoDB…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && results.length === 0 && <p className="catalog-state">No movies match this filter.</p>}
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

export default Movies;
