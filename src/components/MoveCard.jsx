import { useState } from "react";
import { Link } from "react-router-dom";

function MoveCard({ movie, inPlaylist, onTogglePlaylist }) {
  const [posterFailed, setPosterFailed] = useState(false);
  const poster = movie.poster || movie.backdrop;

  return (
    <article className="movie-card">
      <Link to={`/movie/${movie.id}`} className="movie-card-link">
        <div className="movie-poster-wrap">
          {poster && !posterFailed ? (
            <img
              className="movie-poster"
              src={poster}
              alt={`${movie.title} poster`}
              loading="lazy"
              onError={() => setPosterFailed(true)}
            />
          ) : (
            <div className="poster-fallback" aria-label={`${movie.title} poster unavailable`}>
              <span>N</span>
              <strong>{movie.title}</strong>
            </div>
          )}
          <span className="poster-rating">{movie.rating || "NR"}</span>
        </div>
        <div className="movie-card-copy">
          <h3>{movie.title}</h3>
          <p>{[movie.year, movie.genre].filter(Boolean).join(" · ")}</p>
        </div>
      </Link>
      <button
        type="button"
        className={`playlist-toggle${inPlaylist ? " added" : ""}`}
        aria-label={inPlaylist ? `Remove ${movie.title} from playlist` : `Add ${movie.title} to playlist`}
        title={inPlaylist ? "Remove from playlist" : "Add to playlist"}
        onClick={() => onTogglePlaylist(movie.id)}
      >
        {inPlaylist ? "✓" : "+"}
      </button>
    </article>
  );
}

export default MoveCard;
