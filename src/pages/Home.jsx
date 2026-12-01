import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import Hero from "../components/Hero";
import MoveCard from "../components/MoveCard";
import "./home.css";

function MovieShelf({ title, movies, playlist, onTogglePlaylist }) {
  if (!movies.length) return null;

  return (
    <section className="movie-shelf">
      <h2>{title}</h2>
      <div className="movie-shelf-track">
        {movies.map((movie) => (
          <MoveCard
            key={movie.id}
            movie={movie}
            inPlaylist={playlist.includes(movie.id)}
            onTogglePlaylist={onTogglePlaylist}
          />
        ))}
      </div>
    </section>
  );
}

function getRequestErrorMessage(requestError) {
  return requestError.response?.data?.message ||
    requestError.message ||
    "Could not load popular movies from MongoDB.";
}

function Home() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const [unavailableTitle, setUnavailableTitle] = useState("");
  const [popularMovies, setPopularMovies] = useState([]);
  const [popularLoading, setPopularLoading] = useState(true);
  const [popularError, setPopularError] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const navigate = useNavigate();

  const newestMovies = useMemo(
    () => [...movies].sort((a, b) => Number(b.year || 0) - Number(a.year || 0)),
    [movies]
  );
  const trending = useMemo(
    () => movies.filter((movie) => movie.isTrending),
    [movies]
  );
  const carouselMovies = useMemo(() => {
    const trendingIds = new Set(trending.map((movie) => movie.id));
    return [...trending, ...newestMovies.filter((movie) => !trendingIds.has(movie.id))].slice(0, 6);
  }, [newestMovies, trending]);
  const activeFeaturedIndex = carouselMovies.length ? featuredIndex % carouselMovies.length : 0;
  const featured = carouselMovies[activeFeaturedIndex];
  const recommendations = featured
    ? movies.filter(
        (movie) =>
          movie.id !== featured.id &&
          movie.genre &&
          featured.genre &&
          movie.genre.toLowerCase().split(/[•,]/).some((genre) =>
            featured.genre.toLowerCase().includes(genre.trim())
          )
      )
    : [];

  const fetchPopularMovies = useCallback(async () => {
    const { data } = await api.get("/movies", { params: { type: "movie", sort: "popular" } });
    if (!Array.isArray(data)) {
      throw new Error("The popular movies API returned an invalid response.");
    }
    return data.map(normalizeMovie);
  }, []);

  const loadPopularMovies = useCallback(async () => {
    setPopularLoading(true);
    setPopularError("");
    try {
      setPopularMovies(await fetchPopularMovies());
    } catch (requestError) {
      setPopularError(getRequestErrorMessage(requestError));
    } finally {
      setPopularLoading(false);
    }
  }, [fetchPopularMovies]);

  useEffect(() => {
    let active = true;
    fetchPopularMovies()
      .then((data) => {
        if (active) {
          setPopularMovies(data);
          setPopularError("");
        }
      })
      .catch((requestError) => {
        if (active) setPopularError(getRequestErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setPopularLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPopularMovies]);

  useEffect(() => {
    if (carouselMovies.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => {
      setFeaturedIndex((index) => (index + 1) % carouselMovies.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [carouselMovies.length]);

  function showFeatured(index) {
    setFeaturedIndex((index + carouselMovies.length) % carouselMovies.length);
  }

  function openPlayer(movie, mode) {
    const source = mode === "trailer" ? movie.trailerUrl : movie.videoUrl;
    if (!source) {
      setUnavailableTitle(`${mode === "trailer" ? "Trailer" : "Video"} unavailable for ${movie.title}.`);
      return;
    }
    try {
      const safeUrl = new URL(source, window.location.origin);
      if (!["http:", "https:"].includes(safeUrl.protocol)) {
        setUnavailableTitle("This video URL cannot be opened.");
        return;
      }
      window.open(safeUrl.href, "_blank", "noopener,noreferrer");
    } catch {
      setUnavailableTitle("This video URL is invalid.");
    }
  }

  return (
    <div className="home-page">
      {featured && (
        <Hero
          movie={featured}
          slideIndex={activeFeaturedIndex}
          slideCount={carouselMovies.length}
          onSelect={showFeatured}
          onPrevious={() => showFeatured(activeFeaturedIndex - 1)}
          onNext={() => showFeatured(activeFeaturedIndex + 1)}
          onPlay={(movie) => openPlayer(movie, "play")}
          onTrailer={(movie) => openPlayer(movie, "trailer")}
        />
      )}
      {loading && <p className="catalog-state" role="status">Loading titles from MongoDB…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && !movies.length && (
        <p className="catalog-state">No titles are available in the movie library yet.</p>
      )}
      {!error && movies.length > 0 && (
        <div className="home-shelves">
          <MovieShelf title="New This Week" movies={newestMovies.slice(0, 10)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="Trending Now" movies={trending.slice(0, 10)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          {popularLoading && <p className="catalog-state" role="status">Loading popular movies from MongoDB…</p>}
          {!popularLoading && popularError && (
            <div className="catalog-state error-state" role="alert">
              <p>{popularError}</p>
              <button type="button" className="secondary-button" onClick={loadPopularMovies}>Try again</button>
            </div>
          )}
          {!popularLoading && !popularError && (
            <MovieShelf title="Popular Movies" movies={popularMovies.slice(0, 10)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          )}
          <MovieShelf title="Recommended For You" movies={recommendations.slice(0, 10)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
        </div>
      )}
      {unavailableTitle && (
        <div className="player-notice" role="dialog" aria-modal="true" aria-label="Playback unavailable">
          <div className="player-notice-content">
            <button type="button" className="media-close" onClick={() => setUnavailableTitle("")} aria-label="Close">×</button>
            <p>{unavailableTitle}</p>
            <button type="button" className="secondary-button" onClick={() => {
              setUnavailableTitle("");
              navigate(`/movie/${featured?.id}`);
            }}>Movie details</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
