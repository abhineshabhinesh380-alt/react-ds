import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import Hero from "../components/Hero";
import MoveCard from "../components/MoveCard";
import "./home.css";

function KidsShelf({ title, movies, playlist, onTogglePlaylist }) {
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
    <section className="movie-shelf">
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
          className="movie-shelf-track"
          onScroll={updateScrollButtons}
        >
          {movies.map((movie) => (
            <MoveCard
              key={movie.id}
              movie={movie}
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

function isKidsTitle(movie) {
  if (movie.isKids || movie.kids) return true;
  const genreText = [movie.genre, ...(movie.genres || [])].join(" ").toLowerCase();
  if (/\b(kids|children|family|animation|cartoon)\b/.test(genreText)) return true;
  return /^(u|g|pg|tv-y|tv-y7|tv-g|7\+|all)$/i.test(String(movie.rating || "").trim());
}

function Children() {
  const { movies: catalogMovies, playlist, togglePlaylist } = useCatalog();
  const [kidsMovies, setKidsMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [unavailableTitle, setUnavailableTitle] = useState("");
  const navigate = useNavigate();

  const fetchKidsMovies = useCallback(async () => {
    const { data } = await api.get("/movies", { params: { kids: "true", sort: "popular" } });
    if (!Array.isArray(data)) {
      throw new Error("Invalid response from kids movies API.");
    }
    return data.map(normalizeMovie);
  }, []);

  const loadKidsMovies = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setKidsMovies(await fetchKidsMovies());
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not load kids titles.");
    } finally {
      setLoading(false);
    }
  }, [fetchKidsMovies]);

  useEffect(() => {
    let active = true;
    fetchKidsMovies()
      .then((data) => {
        if (active) {
          setKidsMovies(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load kids titles.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchKidsMovies]);

  const displayedKids = useMemo(() => {
    if (kidsMovies.length) return kidsMovies;
    return catalogMovies.filter(isKidsTitle);
  }, [kidsMovies, catalogMovies]);

  const carouselMovies = displayedKids.slice(0, 6);
  const activeFeaturedIndex = carouselMovies.length ? featuredIndex % carouselMovies.length : 0;
  const featured = carouselMovies[activeFeaturedIndex];

  const kidsShows = useMemo(
    () => displayedKids.filter((m) => m.type === "tv"),
    [displayedKids]
  );
  const kidsFilms = useMemo(
    () => displayedKids.filter((m) => m.type !== "tv"),
    [displayedKids]
  );
  const animatedFamily = useMemo(
    () => displayedKids.filter((m) => /animat|family|cartoon/i.test(`${m.genre} ${(m.genres || []).join(" ")}`)),
    [displayedKids]
  );
  const kidsMyList = useMemo(
    () => displayedKids.filter((m) => playlist.includes(m.id)),
    [displayedKids, playlist]
  );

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
    <div className="home-page children-page">
      <div className="children-banner">
        <div className="children-banner-left">
          <span className="home-nav-kids-badge" aria-hidden="true">kids</span>
          <div>
            <strong>Netflix Children</strong>
            <span>Family-friendly movies and shows</span>
          </div>
        </div>
        <Link to="/home" className="children-exit-btn">Exit Kids</Link>
      </div>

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

      {loading && <p className="catalog-state" role="status">Loading kids movies &amp; shows…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={loadKidsMovies}>Try again</button>
        </div>
      )}
      {!loading && !error && !displayedKids.length && (
        <div className="catalog-state">
          <p>No titles found in the <code>kidsmovies</code> collection yet.</p>
        </div>
      )}

      {!error && displayedKids.length > 0 && (
        <div className="home-shelves">
          <KidsShelf title="Popular on Kids" movies={displayedKids.slice(0, 12)} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <KidsShelf title="Kids Movies" movies={kidsFilms} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <KidsShelf title="Kids TV Shows" movies={kidsShows} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <KidsShelf title="Animation &amp; Family" movies={animatedFamily} playlist={playlist} onTogglePlaylist={togglePlaylist} />
          <KidsShelf title="My Kids List" movies={kidsMyList} playlist={playlist} onTogglePlaylist={togglePlaylist} />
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

export default Children;
