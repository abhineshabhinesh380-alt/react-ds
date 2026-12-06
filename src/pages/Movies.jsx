import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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

function Movies() {
  const { movies, loading, error, reloadMovies, playlist, togglePlaylist } = useCatalog();
  const [genre, setGenre] = useState("all");
  const [sortBy, setSortBy] = useState("latest");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [unavailableTitle, setUnavailableTitle] = useState("");
  const navigate = useNavigate();

  const allMovies = useMemo(
    () => movies.filter((movie) => movie.type === "movie"),
    [movies]
  );

  const genres = useMemo(
    () => [...new Set(allMovies.map((movie) => movie.genre).filter(Boolean))].sort(),
    [allMovies]
  );

  const sortedMovies = useMemo(() => {
    const list = [...allMovies];
    return list.sort((a, b) =>
      sortBy === "latest"
        ? Number(b.year || 0) - Number(a.year || 0)
        : a.title.localeCompare(b.title)
    );
  }, [allMovies, sortBy]);

  const filteredResults = useMemo(
    () => (genre === "all" ? sortedMovies : sortedMovies.filter((movie) => movie.genre === genre)),
    [sortedMovies, genre]
  );

  const trendingMovies = useMemo(
    () => sortedMovies.filter((movie) => movie.isTrending),
    [sortedMovies]
  );

  const topTenMovies = useMemo(
    () =>
      [...allMovies]
        .sort((a, b) => {
          const aRank = Number.isFinite(a.rank) ? a.rank : Infinity;
          const bRank = Number.isFinite(b.rank) ? b.rank : Infinity;
          if (aRank !== bRank) return aRank - bRank;
          return (
            Number(b.popularity || b.score || 0) - Number(a.popularity || a.score || 0) ||
            Number(b.year || 0) - Number(a.year || 0)
          );
        })
        .slice(0, 10),
    [allMovies]
  );

  const myListMovies = useMemo(
    () => allMovies.filter((movie) => playlist.includes(movie.id)),
    [allMovies, playlist]
  );

  const carouselMovies = useMemo(() => {
    const trendingIds = new Set(trendingMovies.map((movie) => movie.id));
    return [...trendingMovies, ...sortedMovies.filter((movie) => !trendingIds.has(movie.id))].slice(0, 6);
  }, [trendingMovies, sortedMovies]);

  const activeFeaturedIndex = carouselMovies.length ? featuredIndex % carouselMovies.length : 0;
  const featured = carouselMovies[activeFeaturedIndex];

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

      <section className="content-page" style={{ paddingTop: featured ? "20px" : undefined, paddingBottom: "10px" }}>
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
      </section>

      {loading && <p className="catalog-state" role="status">Loading movies from MongoDB…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={reloadMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && filteredResults.length === 0 && (
        <p className="catalog-state">No movies match this filter.</p>
      )}

      {!loading && !error && filteredResults.length > 0 && genre === "all" && (
        <div className="home-shelves" style={{ marginTop: 0 }}>
          <MovieShelf title="Recently Added Movies" movies={sortedMovies.slice(0, 12)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="Trending Movies" movies={trendingMovies.slice(0, 12)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <MovieShelf title="Top 10 Movies Today" movies={topTenMovies} playlist={playlist} onTogglePlaylist={togglePlaylist} showRank />
          <MovieShelf title="My Movie List" movies={myListMovies} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          {genres.map((genreName) => (
            <MovieShelf
              key={genreName}
              title={genreName}
              movies={sortedMovies.filter((movie) => movie.genre === genreName).slice(0, 12)}
              playlist={playlist}
              onTogglePlaylist={togglePlaylist}
            />
          ))}
        </div>
      )}

      {!loading && !error && filteredResults.length > 0 && genre !== "all" && (
        <section className="content-page" style={{ paddingTop: 0 }}>
          <div className="movie-grid">
            {filteredResults.map((movie) => (
              <MoveCard
                key={movie.id}
                movie={movie}
                inPlaylist={playlist.includes(movie.id)}
                onTogglePlaylist={togglePlaylist}
              />
            ))}
          </div>
        </section>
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

export default Movies;
