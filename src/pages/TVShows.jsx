import { useCallback, useEffect, useMemo, useState } from "react";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function TVShows() {
  const { movies, playlist, togglePlaylist } = useCatalog();
  const [tvShowsData, setTvShowsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTvShows = useCallback(async () => {
    const { data } = await api.get("/movies", { params: { type: "tv" } });
    if (!Array.isArray(data)) {
      throw new Error("Invalid response from TV shows API.");
    }
    return data.map(normalizeMovie);
  }, []);

  const loadTvShows = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTvShowsData(await fetchTvShows());
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not load TV shows.");
    } finally {
      setLoading(false);
    }
  }, [fetchTvShows]);

  useEffect(() => {
    let active = true;
    fetchTvShows()
      .then((data) => {
        if (active) {
          setTvShowsData(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load TV shows.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchTvShows]);

  const shows = useMemo(() => {
    const source = tvShowsData.length
      ? tvShowsData
      : movies.filter((movie) => movie.type === "tv");
    return [...source].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  }, [tvShowsData, movies]);

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SERIES AND EPISODIC STORIES</p>
          <h2>TV Shows</h2>
        </div>
      </div>
      {loading && <p className="catalog-state" role="status">Loading TV shows…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={loadTvShows}>Try again</button>
        </div>
      )}
      {!loading && !error && shows.length === 0 && (
        <p className="catalog-state">No titles found in the <code>tv-shows</code> collection yet.</p>
      )}
      {!loading && !error && shows.length > 0 && (
        <div className="movie-grid">
          {shows.map((movie) => (
            <MoveCard key={movie.id} movie={movie} inPlaylist={playlist.includes(movie.id)} onTogglePlaylist={togglePlaylist} />
          ))}
        </div>
      )}
    </section>
  );
}

export default TVShows;
