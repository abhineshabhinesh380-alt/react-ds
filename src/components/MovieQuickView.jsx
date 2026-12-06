import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

function MovieQuickView({ movie, movies, playlist, likes, onTogglePlaylist, onToggleLike, onClose }) {
  const [activeMovie, setActiveMovie] = useState(movie);
  const [muted, setMuted] = useState(true);
  const [previewFailed, setPreviewFailed] = useState(false);
  const videoRef = useRef(null);
  const previewUrl = /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(activeMovie.trailerUrl || "")
    ? activeMovie.trailerUrl
    : "";
  const inPlaylist = playlist.includes(activeMovie.id);
  const liked = likes.includes(activeMovie.id);
  const relatedMovies = movies
    .filter((item) =>
      item.id !== activeMovie.id &&
      item.genre &&
      activeMovie.genre &&
      item.genre.toLowerCase().split(/[•,]/).some((genre) =>
        activeMovie.genre.toLowerCase().includes(genre.trim())
      )
    )
    .slice(0, 6);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  function toggleMuted() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) videoRef.current.muted = nextMuted;
  }

  function selectRelated(item) {
    setActiveMovie(item);
    setPreviewFailed(false);
    setMuted(true);
  }

  return createPortal(
    <div
      className="movie-quickview-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <article
        className="movie-quickview"
        role="dialog"
        aria-modal="true"
        aria-label={`${activeMovie.title} details`}
      >
        <section
          className="movie-quickview-hero"
          style={activeMovie.backdrop || activeMovie.poster
            ? { backgroundImage: `url("${activeMovie.backdrop || activeMovie.poster}")` }
            : undefined}
        >
          {previewUrl && !previewFailed && (
            <video
              ref={videoRef}
              className="movie-quickview-preview"
              src={previewUrl}
              autoPlay
              muted={muted}
              loop
              playsInline
              aria-hidden="true"
              onError={() => setPreviewFailed(true)}
            />
          )}
          <div className="movie-quickview-shade" aria-hidden="true" />
          <button type="button" className="movie-quickview-close" onClick={onClose} aria-label="Close movie details">×</button>
          <div className="movie-quickview-hero-copy">
            <span className="eyebrow">{activeMovie.type === "tv" ? "SERIES" : "NETFLIX FILM"}</span>
            <h2>{activeMovie.title}</h2>
            <div className="movie-quickview-actions">
              <Link to={`/movie/${activeMovie.id}?autoplay=play`} className="movie-quickview-play" onClick={onClose}>
                <span aria-hidden="true">▶</span> Play
              </Link>
              <button
                type="button"
                className={`movie-quickview-round${inPlaylist ? " added" : ""}`}
                onClick={() => onTogglePlaylist(activeMovie.id)}
                aria-label={inPlaylist ? "Remove from My List" : "Add to My List"}
                title={inPlaylist ? "Remove from My List" : "Add to My List"}
              >
                {inPlaylist ? "✓" : "+"}
              </button>
              <button
                type="button"
                className={`movie-quickview-round movie-quickview-like${liked ? " liked" : ""}`}
                onClick={() => onToggleLike(activeMovie.id)}
                aria-label={liked ? "Unlike this title" : "Like this title"}
                aria-pressed={liked}
                title={liked ? "Unlike" : "Like"}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm2 0 4-8c2.4 0 3.8 2.4 2.9 4.6L15 10h4.2a2.8 2.8 0 0 1 2.7 3.5l-1.6 6.1a3 3 0 0 1-2.9 2.2H9V10Z" />
                </svg>
              </button>
              {previewUrl && (
                <button
                  type="button"
                  className="movie-quickview-round movie-quickview-volume"
                  onClick={toggleMuted}
                  aria-label={muted ? "Unmute preview" : "Mute preview"}
                >
                  {muted ? "◖" : "◗"}
                </button>
              )}
              <Link
                to={`/movie/${activeMovie.id}`}
                className="movie-quickview-more"
                onClick={onClose}
              >
                More Info
              </Link>
            </div>
          </div>
        </section>

        <section className="movie-quickview-information">
          <div className="movie-quickview-main">
            <div className="movie-quickview-metadata">
              {activeMovie.year && <span>{activeMovie.year}</span>}
              {activeMovie.duration && <span>{activeMovie.duration}</span>}
              {activeMovie.quality && <span className="movie-quickview-quality">{activeMovie.quality}</span>}
              {activeMovie.rating && <span className="movie-quickview-rating">{activeMovie.rating}</span>}
            </div>
            {activeMovie.description && <p className="movie-quickview-description">{activeMovie.description}</p>}
          </div>
          <aside className="movie-quickview-sidebar">
            {activeMovie.cast && (
              <p><span>Cast:</span> {activeMovie.cast}</p>
            )}
            {activeMovie.genre && (
              <p><span>Genres:</span> {activeMovie.genre}</p>
            )}
          </aside>
        </section>

        {relatedMovies.length > 0 && (
          <section className="movie-quickview-related">
            <h3>{activeMovie.collection || "More Like This"}</h3>
            <div className="movie-quickview-related-track">
              {relatedMovies.map((item) => (
                <button
                  type="button"
                  className="movie-quickview-related-card"
                  key={item.id}
                  onClick={() => selectRelated(item)}
                  aria-label={`Show details for ${item.title}`}
                >
                  {item.backdrop || item.poster
                    ? <img src={item.backdrop || item.poster} alt="" loading="lazy" />
                    : <span className="movie-quickview-related-fallback">N</span>}
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>,
    document.body
  );
}

export default MovieQuickView;
