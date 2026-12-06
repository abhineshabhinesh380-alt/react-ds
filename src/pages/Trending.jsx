import { useCallback, useEffect, useMemo, useState } from "react";
import api, { normalizeMovie } from "../api";
import useCatalog from "../components/useCatalog";
import MoveCard from "../components/MoveCard";
import "./home.css";

function Trending() {
  const { movies, playlist, togglePlaylist } = useCatalog();
  const [sortBy, setSortBy] = useState("popularity");
  const [trendingData, setTrendingData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTrending = useCallback(async () => {
    const { data } = await api.get("/movies", { params: { trending: "true", sort: "popular" } });
    if (!Array.isArray(data)) {
      throw new Error("Invalid response from trending API.");
    }
    return data.map(normalizeMovie);
  }, []);

  const loadTrending = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTrendingData(await fetchTrending());
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Could not load trending titles.");
    } finally {
      setLoading(false);
    }
  }, [fetchTrending]);

  useEffect(() => {
    let active = true;
    fetchTrending()
      .then((data) => {
        if (active) {
          setTrendingData(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load trending titles.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchTrending]);

  const trending = useMemo(() => {
    const source = trendingData.length
      ? trendingData
      : movies.filter((movie) => movie.isTrending);
    return [...source].sort((a, b) =>
      sortBy === "year"
        ? Number(b.year || 0) - Number(a.year || 0)
        : Number(b.popularity || b.score || parseFloat(b.rating) || 0) -
          Number(a.popularity || a.score || parseFloat(a.rating) || 0)
    );
  }, [trendingData, movies, sortBy]);

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">WHAT EVERYONE IS WATCHING</p>
          <h2>Trending Now</h2>
        </div>
        <label className="sort-control">
          Sort by
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="popularity">Popularity</option>
            <option value="year">Latest year</option>
          </select>
        </label>
      </div>
      {loading && <p className="catalog-state" role="status">Loading trending titles…</p>}
      {!loading && error && (
        <div className="catalog-state error-state" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={loadTrending}>Try again</button>
        </div>
      )}
      {!loading && !error && trending.length === 0 && (
        <p className="catalog-state">No titles found in the <code>trending</code> collection yet.</p>
      )}
      {!loading && !error && trending.length > 0 && (
        <div className="movie-grid">
          {trending.map((movie) => (
            <MoveCard
              key={movie.id}
              movie={movie}
              inPlaylist={playlist.includes(movie.id)}
              onTogglePlaylist={togglePlaylist}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Trending;
