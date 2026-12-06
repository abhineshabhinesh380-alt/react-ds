import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import Hero from "../components/Hero";
import MoveCard from "../components/MoveCard";
import "./home.css";

function MovieShelf({ title, movies, playlist, onTogglePlaylist, showRank = false }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollLeft(track.scrollLeft > 8);
    setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [movies.length, updateScrollButtons]);

  if (!movies.length) return null;

  function scrollShelf(direction) {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(track.clientWidth * 0.78, 320);
    track.scrollBy({ left: direction * distance, behavior: "smooth" });
  }

  return (
    <section className={`movie-shelf${showRank ? " movie-shelf-top-ten" : ""}`}>
      <h2>{title}</h2>
      <div className="movie-shelf-wrap">
        {canScrollLeft && (
          <button
            type="button"
            className="shelf-nav-arrow shelf-nav-left"
            onClick={() => scrollShelf(-1)}
            aria-label={`Scroll ${title} left`}
          >
            ‹
          </button>
        )}
        <div
          ref={trackRef}
          className={`movie-shelf-track${showRank ? " top-ten-track" : ""}`}
          onScroll={updateScrollButtons}
        >
          {movies.map((movie, index) => (
            <MoveCard
              key={movie.id}
              movie={movie}
              rank={showRank ? (movie.rank || index + 1) : undefined}
              inPlaylist={playlist.includes(movie.id)}
              onTogglePlaylist={onTogglePlaylist}
            />
          ))}
        </div>
        {canScrollRight && (
          <button
            type="button"
            className="shelf-nav-arrow shelf-nav-right"
            onClick={() => scrollShelf(1)}
            aria-label={`Scroll ${title} right`}
          >
            ›
          </button>
        )}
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
  const {
    movies,
    loading,
    error,
    reloadMovies,
    playlist,
    togglePlaylist,
    profiles,
    activeProfileId,
  } = useCatalog();
  const [unavailableTitle, setUnavailableTitle] = useState("");
  const [popularMovies, setPopularMovies] = useState([]);
  const [popularLoading, setPopularLoading] = useState(true);
  const [popularError, setPopularError] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const navigate = useNavigate();

  const newestMovies = useMemo(
    () => [...movies].sort((a, b) => {
      const addedDifference =
        (Date.parse(b.createdAt || b.addedAt || "") || 0) -
        (Date.parse(a.createdAt || a.addedAt || "") || 0);
      return addedDifference || Number(b.year || 0) - Number(a.year || 0);
    }),
    [movies]
  );
  const recentlyAddedMovies = newestMovies.slice(0, 10);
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
  const activeProfile = profiles.find((profile) => profile._id === activeProfileId);
  const myListMovies = playlist
    .map((id) => movies.find((movie) => movie.id === id))
    .filter(Boolean);
  const continueWatching = (activeProfile?.watchHistory || [])
    .map((entry) => movies.find((movie) => movie.id === entry.movieId))
    .filter(Boolean);
  const topTen = [...movies]
    .filter((movie) => movie.type === "movie")
    .sort((a, b) => {
      const aRank = Number.isFinite(a.rank) ? a.rank : Infinity;
      const bRank = Number.isFinite(b.rank) ? b.rank : Infinity;
      if (aRank !== bRank) return aRank - bRank;
      return (
        Number(b.popularity || b.score || 0) - Number(a.popularity || a.score || 0) ||
        Number(b.year || 0) - Number(a.year || 0)
      );
    })
    .slice(0, 10);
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
    navigate(`/movie/${movie.id}?autoplay=${mode === "trailer" ? "trailer" : "play"}`);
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
          <MovieShelf title="Recently Added" movies={recentlyAddedMovies} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="Trending Now" movies={trending.slice(0, 10)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="Top 10 Movies in India Today" movies={topTen} playlist={playlist} onTogglePlaylist={togglePlaylist} showRank />
          <MovieShelf title="Continue Watching" movies={continueWatching} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="My List" movies={myListMovies} playlist={playlist} onTogglePlaylist={togglePlaylist} />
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
