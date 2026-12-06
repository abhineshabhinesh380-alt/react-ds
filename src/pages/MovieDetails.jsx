import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import useAuth from "../components/useAuth";
import MoveCard from "../components/MoveCard";
import "./home.css";

function getYouTubeVideoId(url) {
  const match = url?.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || "";
}

function getYouTubeEmbed(url, background = false) {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return "";
  const parameters = background
    ? `autoplay=1&mute=1&controls=0&loop=1&playlist=${videoId}&rel=0`
    : "autoplay=1&rel=0";
  return `https://www.youtube.com/embed/${videoId}?${parameters}`;
}

function MovieDetails() {
  const { id } = useParams();
  const requestedMode = new URLSearchParams(window.location.search).get("autoplay");
  const { movies, playlist, togglePlaylist, activeProfileId, reloadProfiles } = useCatalog();
  const { user } = useAuth();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mediaMode, setMediaMode] = useState(
    ["play", "trailer"].includes(requestedMode) ? requestedMode : ""
  );
  const [playbackMessage, setPlaybackMessage] = useState("");
  const lastHistorySave = useRef(0);

  useEffect(() => {
    let active = true;
    api.get(`/movies/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) {
          setMovie(normalizeMovie(data));
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Could not load this title.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const relatedMovies = useMemo(() => {
    if (!movie?.genre) return [];
    return movies
      .filter(
        (item) =>
          item.id !== movie.id &&
          item.genre?.toLowerCase().includes(movie.genre.toLowerCase())
      )
      .slice(0, 6);
  }, [movie, movies]);

  const backgroundVideoUrl = movie?.trailerUrl || "";
  const backgroundEmbedUrl = getYouTubeEmbed(backgroundVideoUrl, true);
  const backgroundDirectVideo = /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(backgroundVideoUrl);
  const mediaUrl = mediaMode === "trailer" ? movie?.trailerUrl : movie?.videoUrl;
  const embedUrl = getYouTubeEmbed(mediaUrl);
  const directVideo = Boolean(mediaUrl && /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(mediaUrl));

  function startPlayback(mode) {
    const source = mode === "trailer" ? movie?.trailerUrl : movie?.videoUrl;
    setMediaMode(mode);
    setPlaybackMessage("");

    if (!source) {
      setPlaybackMessage(`A ${mode === "trailer" ? "trailer" : "movie video"} has not been added for this title.`);
      return;
    }

    if (!getYouTubeEmbed(source) && !/\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(source)) {
      setPlaybackMessage("This video URL cannot be played here. Use the link below to open it.");
      return;
    }

    if (document.fullscreenElement) return;
    if (!document.documentElement.requestFullscreen) {
      setPlaybackMessage("Fullscreen is unavailable. Use the player controls to expand the video.");
      return;
    }
    document.documentElement.requestFullscreen().catch(() => {
      setPlaybackMessage("Fullscreen was blocked. Use the player controls to expand the video.");
    });
  }

  function closePlayer() {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen()
        .then(() => setMediaMode(""))
        .catch(() => setPlaybackMessage("Press Esc to exit fullscreen, then close the player."));
      return;
    }
    setMediaMode("");
  }

  async function saveWatchProgress(progressSeconds) {
    if (!user || !activeProfileId || !movie?.id || !Number.isFinite(progressSeconds)) return;
    const now = Date.now();
    if (now - lastHistorySave.current < 15000 && progressSeconds > 0) return;
    lastHistorySave.current = now;
    try {
      await api.post(`/api/profiles/${activeProfileId}/history`, {
        movieId: movie.id,
        progressSeconds: Math.floor(progressSeconds),
      });
    } catch (requestError) {
      setPlaybackMessage(requestError.response?.data?.message || "Could not save your viewing progress.");
    }
  }

  if (loading) return <p className="catalog-state" role="status">Loading movie details…</p>;
  if (error || !movie) {
    return (
      <div className="catalog-state error-state" role="alert">
        <p>{error || "Movie not found."}</p>
        <Link to="/movies" className="secondary-button">Back to movies</Link>
      </div>
    );
  }
  if (movie.id !== id) {
    return <p className="catalog-state" role="status">Loading movie details…</p>;
  }

  return (
    <article className="details-page">
      <section
        className="details-hero"
        style={movie.backdrop || movie.poster ? {
          backgroundImage: `url("${movie.backdrop || movie.poster}")`,
        } : undefined}
      >
        {backgroundEmbedUrl ? (
          <iframe
            className="details-background-embed"
            src={backgroundEmbedUrl}
            title={`${movie.title} trailer preview`}
            allow="autoplay; encrypted-media"
            tabIndex="-1"
            aria-hidden="true"
          />
        ) : backgroundDirectVideo ? (
          <video
            className="details-background-video"
            src={backgroundVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
          />
        ) : null}
        <Link to="/movies" className="back-link">← Back to movies</Link>
        <div className="details-shade" aria-hidden="true" />
        <div className="details-copy">
          <span className="eyebrow">{movie.type === "tv" ? "SERIES" : "FEATURE FILM"}</span>
          <h1>{movie.title}</h1>
          <div className="details-meta">
            {movie.year && <span>{movie.year}</span>}
            {movie.duration && <span>{movie.duration}</span>}
            {movie.genre && <span>{movie.genre}</span>}
            {movie.rating && <span className="details-rating">★ {movie.rating}</span>}
          </div>
          <p className="details-description">{movie.description || "No description is available for this title."}</p>
          {movie.cast && <p className="details-cast"><strong>Cast:</strong> {movie.cast}</p>}
          <div className="featured-actions">
            <button type="button" className="primary-button" onClick={() => startPlayback("play")}>▶ Play</button>
            <button type="button" className="secondary-button" onClick={() => startPlayback("trailer")}>▷ Watch Trailer</button>
            <button
              type="button"
              className={`secondary-button${playlist.includes(movie.id) ? " selected" : ""}`}
              onClick={() => togglePlaylist(movie.id)}
            >
              {playlist.includes(movie.id) ? "✓ In My Playlist" : "+ My Playlist"}
            </button>
          </div>
        </div>
      </section>

      {mediaMode && (
        <div className="details-player-overlay" role="dialog" aria-modal="true" aria-label={`${mediaMode === "trailer" ? "Trailer" : "Now playing"}: ${movie.title}`}>
          <div className="details-player-heading">
            <h2>{mediaMode === "trailer" ? "Trailer" : "Now Playing"} · {movie.title}</h2>
            <button type="button" className="details-player-close" onClick={closePlayer} aria-label="Close video player">×</button>
          </div>
          {playbackMessage && <p className="details-player-message" role="status">{playbackMessage}</p>}
          {embedUrl ? (
            <iframe
              className="details-player-media"
              src={embedUrl}
              title={`${movie.title} ${mediaMode}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : directVideo ? (
            <video
              className="details-player-media"
              src={mediaUrl}
              controls
              autoPlay
              playsInline
              onTimeUpdate={(event) => saveWatchProgress(event.currentTarget.currentTime)}
              onEnded={async (event) => {
                await saveWatchProgress(event.currentTarget.currentTime);
                if (user) {
                  try {
                    await reloadProfiles();
                  } catch (requestError) {
                    setPlaybackMessage(requestError.message || "Could not refresh your viewing history.");
                  }
                }
              }}
              onError={() => setPlaybackMessage("This video could not be played. Check that the video URL is reachable.")}
            />
          ) : mediaUrl ? (
            <p className="details-player-message">
              <a href={mediaUrl} target="_blank" rel="noreferrer">Open the video in a new tab ↗</a>
            </p>
          ) : (
            <p className="details-player-message">{playbackMessage}</p>
          )}
        </div>
      )}

      {relatedMovies.length > 0 && (
        <section className="movie-shelf">
          <h2>More Like This</h2>
          <div className="movie-shelf-track">
            {relatedMovies.map((item) => (
              <MoveCard key={item.id} movie={item} inPlaylist={playlist.includes(item.id)} onTogglePlaylist={togglePlaylist} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export default MovieDetails;
