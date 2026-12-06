import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useCatalog from "./useCatalog";
import MovieQuickView from "./MovieQuickView";

const HOVER_DELAY_MS = 700;
const TRAILER_START_DELAY_MS = 2000; // 2 seconds after expansion
const ACTIVE_CARD_EVENT = "netflix:active-preview-card";

function isRecentlyAdded(movie) {
  if (typeof movie.recentlyAdded === "boolean") return movie.recentlyAdded;
  const timestamp = Date.parse(movie.createdAt || movie.addedAt || "");
  if (!Number.isFinite(timestamp)) return false;
  const ageDays = (Date.now() - timestamp) / (24 * 60 * 60 * 1000);
  return ageDays >= 0 && ageDays <= 45;
}

function getYouTubeVideoId(url) {
  const match = url?.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || "";
}

function isDirectVideoUrl(url) {
  return Boolean(url && /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(url));
}

function TopTenNumber({ rank }) {
  const digits = String(rank);
  const isTwoDigits = digits.length > 1;
  return (
    <svg
      className={`top-ten-svg${isTwoDigits ? " two-digits" : ""}`}
      viewBox={isTwoDigits ? "0 0 180 150" : "0 0 115 150"}
      aria-hidden="true"
    >
      <text
        x="50%"
        y="128"
        textAnchor="middle"
        className="top-ten-svg-text"
      >
        {digits}
      </text>
    </svg>
  );
}

function SpeakerIcon({ muted }) {
  return muted ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5Zm8.5 7 2.5 2.5-1.4 1.4L18 13.4l-2.5 2.5-1.4-1.4L16.6 12l-2.5-2.5 1.4-1.4L18 10.6l2.5-2.5 1.4 1.4L19.5 12Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5Zm4.5 3.2a5.5 5.5 0 0 1 0 7.6l-1.4-1.4a3.5 3.5 0 0 0 0-4.8l1.4-1.4Zm2.8-2.8a9.5 9.5 0 0 1 0 13.2l-1.4-1.4a7.5 7.5 0 0 0 0-10.4l1.4-1.4Z" />
    </svg>
  );
}

function MoveCard({ movie, inPlaylist, onTogglePlaylist, rank }) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [expandedPosterFailed, setExpandedPosterFailed] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [edgeAlign, setEdgeAlign] = useState("center");
  const [muted, setMuted] = useState(true);
  const [trailerActive, setTrailerActive] = useState(false);
  const [trailerReady, setTrailerReady] = useState(false);
  const [trailerFailed, setTrailerFailed] = useState(false);

  const cardRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const trailerStartTimerRef = useRef(null);
  const videoRef = useRef(null);
  const iframeRef = useRef(null);

  const { movies, playlist, togglePlaylist, likes, toggleLike } = useCatalog();

  const cardPoster = rank
    ? (movie.thumbnail || movie.poster || movie.backdrop)
    : (movie.backdrop || movie.poster);
  const landscapePoster = movie.backdrop || movie.poster || movie.thumbnail;
  const trailerUrl = movie.trailerUrl || movie.trailer || "";
  const directTrailer = isDirectVideoUrl(trailerUrl);
  const youtubeId = getYouTubeVideoId(trailerUrl);
  const hasTrailer = Boolean(directTrailer || youtubeId);
  const recentlyAdded = isRecentlyAdded(movie);

  const genresList = Array.isArray(movie.genres) && movie.genres.length
    ? movie.genres
    : (movie.genre || "").split(/[•,]/).map((g) => g.trim()).filter(Boolean);

  const typeLabel = movie.type === "tv" ? "Series" : "Film";
  const qualityLabel = movie.quality || movie.videoQuality || "";
  const closeQuickView = useCallback(() => setQuickViewOpen(false), []);

  const stopTrailer = useCallback(() => {
    window.clearTimeout(trailerStartTimerRef.current);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setTrailerActive(false);
    setTrailerReady(false);
  }, []);

  const collapsePreview = useCallback(() => {
    window.clearTimeout(hoverTimerRef.current);
    stopTrailer();
    setIsExpanded(false);
    setMuted(true);
  }, [stopTrailer]);

  useEffect(() => {
    function handleOtherCardActive(event) {
      if (event.detail !== movie.id) {
        collapsePreview();
      }
    }
    window.addEventListener(ACTIVE_CARD_EVENT, handleOtherCardActive);
    return () => {
      window.removeEventListener(ACTIVE_CARD_EVENT, handleOtherCardActive);
      window.clearTimeout(hoverTimerRef.current);
      window.clearTimeout(trailerStartTimerRef.current);
    };
  }, [collapsePreview, movie.id]);

  function computeEdgeAlignment() {
    const el = cardRef.current;
    if (!el) return "center";
    const rect = el.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    if (rect.left < 120) return "left";
    if (viewportWidth - rect.right < 120) return "right";
    return "center";
  }

  function handleMouseEnter() {
    if (window.matchMedia("(hover: none)").matches) return;
    window.clearTimeout(hoverTimerRef.current);
    window.clearTimeout(trailerStartTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent(ACTIVE_CARD_EVENT, { detail: movie.id }));
      setEdgeAlign(computeEdgeAlignment());
      setTrailerActive(false);
      setTrailerReady(false);
      setTrailerFailed(false);
      setMuted(true);
      setIsExpanded(true);

      if (hasTrailer) {
        trailerStartTimerRef.current = window.setTimeout(() => {
          setTrailerActive(true);
        }, TRAILER_START_DELAY_MS);
      }
    }, HOVER_DELAY_MS);
  }

  function handleMouseLeave() {
    collapsePreview();
  }

  function toggleMuted(event) {
    event.preventDefault();
    event.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({
          event: "command",
          func: nextMuted ? "mute" : "unMute",
          args: [],
        }),
        "*"
      );
    }
  }

  const youtubeEmbedSrc = youtubeId
    ? `https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&enablejsapi=1&playsinline=1&rel=0&modestbranding=1`
    : "";

  const showTrailerVideo = isExpanded && hasTrailer && trailerActive && !trailerFailed;

  return (
    <article
      ref={cardRef}
      className={`movie-card${rank ? " movie-card-ranked" : ""}${isExpanded ? " is-expanded" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="movie-card-base">
        {rank && <TopTenNumber rank={rank} />}
        <Link
          to={`/movie/${movie.id}`}
          className="movie-card-link"
          aria-label={`More details about ${movie.title}`}
        >
          <div className={`movie-poster-wrap${rank ? " ranked-poster-wrap" : ""}`}>
            {cardPoster && !posterFailed ? (
              <img
                className="movie-poster"
                src={cardPoster}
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
            {recentlyAdded && <span className="movie-recent-badge">Recently added</span>}
          </div>
          <div className="movie-card-copy">
            <h3>{movie.title}</h3>
            <p>{[movie.year, movie.genre].filter(Boolean).join(" · ")}</p>
          </div>
        </Link>

        <div className="movie-card-quick-actions">
          <button
            type="button"
            className={`movie-card-quick-like${likes.includes(movie.id) ? " liked" : ""}`}
            aria-label={likes.includes(movie.id) ? `Unlike ${movie.title}` : `Like ${movie.title}`}
            aria-pressed={likes.includes(movie.id)}
            title={likes.includes(movie.id) ? "Unlike" : "Like"}
            onClick={() => toggleLike(movie.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm2 0 4-8c2.4 0 3.8 2.4 2.9 4.6L15 10h4.2a2.8 2.8 0 0 1 2.7 3.5l-1.6 6.1a3 3 0 0 1-2.9 2.2H9V10Z" />
            </svg>
          </button>
          <button
            type="button"
            className={`movie-card-quick-add${inPlaylist ? " added" : ""}`}
            aria-label={inPlaylist ? `Remove ${movie.title} from My List` : `Add ${movie.title} to My List`}
            title={inPlaylist ? "Remove from My List" : "Add to My List"}
            onClick={() => onTogglePlaylist(movie.id)}
          >
            {inPlaylist ? "✓" : "+"}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          className={`movie-expanded-preview align-${edgeAlign}`}
          role="region"
          aria-label={`${movie.title} preview`}
        >
          <div className="movie-expanded-media">
            {landscapePoster && !expandedPosterFailed ? (
              <img
                className="movie-expanded-poster"
                src={landscapePoster}
                alt={`${movie.title} landscape preview`}
                onError={() => setExpandedPosterFailed(true)}
              />
            ) : (
              <div className="poster-fallback">
                <span>N</span>
                <strong>{movie.title}</strong>
              </div>
            )}

            {showTrailerVideo && directTrailer && (
              <video
                ref={videoRef}
                className={`movie-expanded-video${trailerReady ? " is-ready" : ""}`}
                src={trailerUrl}
                poster={landscapePoster || undefined}
                autoPlay
                muted={muted}
                playsInline
                onCanPlay={() => setTrailerReady(true)}
                onEnded={stopTrailer}
                onError={() => setTrailerFailed(true)}
              />
            )}

            {showTrailerVideo && !directTrailer && youtubeEmbedSrc && (
              <iframe
                ref={iframeRef}
                className={`movie-expanded-video movie-expanded-iframe${trailerReady ? " is-ready" : ""}`}
                src={youtubeEmbedSrc}
                title={`${movie.title} trailer`}
                allow="autoplay; encrypted-media"
                tabIndex={-1}
                onLoad={() => setTrailerReady(true)}
              />
            )}

            <div className="movie-expanded-media-shade" aria-hidden="true" />

            <div className="movie-expanded-media-overlay">
              <h4 className="movie-expanded-title">{movie.title}</h4>
              {hasTrailer && !trailerFailed && (
                <button
                  type="button"
                  className="movie-expanded-mute"
                  onClick={toggleMuted}
                  aria-label={muted ? `Unmute ${movie.title} trailer` : `Mute ${movie.title} trailer`}
                  title={muted ? "Unmute" : "Mute"}
                >
                  <SpeakerIcon muted={muted} />
                </button>
              )}
            </div>
          </div>

          <div className="movie-expanded-body">
            <div className="movie-hover-actions">
              <Link
                to={`/movie/${movie.id}?autoplay=play`}
                className="movie-hover-play"
                aria-label={`Play ${movie.title}`}
                title="Play"
              >
                ▶
              </Link>
              <button
                type="button"
                className={`movie-hover-add${inPlaylist ? " added" : ""}`}
                aria-label={inPlaylist ? `Remove ${movie.title} from My List` : `Add ${movie.title} to My List`}
                title={inPlaylist ? "Remove from My List" : "Add to My List"}
                onClick={() => onTogglePlaylist(movie.id)}
              >
                {inPlaylist ? "✓" : "+"}
              </button>
              <button
                type="button"
                className={`movie-hover-like${likes.includes(movie.id) ? " liked" : ""}`}
                aria-label={likes.includes(movie.id) ? `Unlike ${movie.title}` : `Like ${movie.title}`}
                aria-pressed={likes.includes(movie.id)}
                title={likes.includes(movie.id) ? "Unlike" : "Like"}
                onClick={() => toggleLike(movie.id)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm2 0 4-8c2.4 0 3.8 2.4 2.9 4.6L15 10h4.2a2.8 2.8 0 0 1 2.7 3.5l-1.6 6.1a3 3 0 0 1-2.9 2.2H9V10Z" />
                </svg>
              </button>
              <button
                type="button"
                className="movie-hover-more"
                onClick={() => {
                  collapsePreview();
                  setQuickViewOpen(true);
                }}
                aria-label={`More information about ${movie.title}`}
                title="More Info"
              >
                ⌄
              </button>
            </div>

            <div className="movie-expanded-meta">
              <span className="meta-type">{typeLabel}</span>
              {movie.rating && <span className="meta-rating">{movie.rating}</span>}
              {movie.duration && <span className="meta-duration">{movie.duration}</span>}
              {qualityLabel && <span className="meta-quality">{qualityLabel}</span>}
            </div>

            {genresList.length > 0 && (
              <p className="movie-expanded-genres">
                {genresList.join("  •  ")}
              </p>
            )}

            {movie.description && (
              <p className="movie-expanded-desc">{movie.description}</p>
            )}
          </div>
        </div>
      )}

      {quickViewOpen && (
        <MovieQuickView
          movie={movie}
          movies={movies}
          playlist={playlist}
          likes={likes}
          onTogglePlaylist={togglePlaylist}
          onToggleLike={toggleLike}
          onClose={closeQuickView}
        />
      )}
    </article>
  );
}

export default MoveCard;
