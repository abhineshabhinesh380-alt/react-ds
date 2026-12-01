import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useCatalog from "../components/useCatalog";
import "./home.css";

function Shuffle() {
  const { movies, shuffleId, loading, error, reloadMovies } = useCatalog();
  const [selectedId, setSelectedId] = useState("");
  const movie = useMemo(
    () =>
      movies.find((item) => item.id === selectedId || item.id === shuffleId) ||
      movies[0] ||
      null,
    [movies, selectedId, shuffleId]
  );

  function chooseAnother() {
    if (!movies.length) return;
    const options = movies.filter((item) => item.id !== movie?.id);
    const next = options.length ? options[Math.floor(Math.random() * options.length)] : movies[0];
    setSelectedId(next.id);
  }

  return (
    <section className="content-page shuffle-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">LET FATE PICK TONIGHT</p>
          <h2>Surprise Me</h2>
        </div>
        <button type="button" className="primary-button" onClick={chooseAnother} disabled={loading || movies.length < 2}>
          ⤨ Pick another
        </button>
      </div>
      {loading && <p className="catalog-state" role="status">Choosing from your library…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && movie && (
        <article className="shuffle-result">
          <div
            className="shuffle-art"
            style={movie.backdrop || movie.poster ? { backgroundImage: `linear-gradient(90deg,rgba(0,0,0,.8),transparent),url("${movie.backdrop || movie.poster}")` } : undefined}
          />
          <div className="shuffle-copy">
            <span className="eyebrow">YOUR RANDOM PICK</span>
            <h3>{movie.title}</h3>
            <p>{[movie.year, movie.genre, movie.rating && `★ ${movie.rating}`].filter(Boolean).join(" · ")}</p>
            <p>{movie.description || "Open the details to learn more about this title."}</p>
            <Link to={`/movie/${movie.id}`} className="primary-button">View details</Link>
          </div>
        </article>
      )}
      {!loading && !error && !movie && <p className="catalog-state">No movies are available to shuffle.</p>}
    </section>
  );
}

export default Shuffle;
