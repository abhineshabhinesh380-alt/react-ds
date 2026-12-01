import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import api, { normalizeMovie } from "../api";
import CatalogContext from "./catalogContext";

const PLAYLIST_STORAGE_KEY = "netflix_my_list";

function readPlaylist() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYLIST_STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return [...new Set(
      saved
        .map((item) => typeof item === "string" ? item : item?.id || item?._id)
        .filter((id) => typeof id === "string")
    )];
  } catch {
    return [];
  }
}

function catalogReducer(state, action) {
  switch (action.type) {
    case "loading":
      return { ...state, loading: true, error: "" };
    case "success":
      return {
        movies: action.movies,
        shuffleId: action.shuffleId,
        loading: false,
        error: "",
      };
    case "error":
      return { ...state, loading: false, error: action.message };
    default:
      return state;
  }
}

function CatalogProvider({ children }) {
  const [catalog, dispatch] = useReducer(catalogReducer, {
    movies: [],
    shuffleId: "",
    loading: true,
    error: "",
  });
  const [playlist, setPlaylist] = useState(readPlaylist);
  const [playlistError, setPlaylistError] = useState("");

  const reloadMovies = useCallback(async () => {
    dispatch({ type: "loading" });
    try {
      const { data } = await api.get("/movies");
      if (!Array.isArray(data)) {
        throw new Error("The movie API returned an invalid response.");
      }
      const movies = data.map(normalizeMovie);
      const shuffleId = movies.length
        ? movies[Math.floor(Math.random() * movies.length)].id
        : "";
      dispatch({ type: "success", movies, shuffleId });
    } catch (requestError) {
      dispatch({
        type: "error",
        message:
          requestError.response?.data?.message ||
          requestError.message ||
          "Could not connect to the movie API.",
      });
    }
  }, []);

  useEffect(() => {
    reloadMovies();
  }, [reloadMovies]);

  const togglePlaylist = useCallback((movieId) => {
    if (!movieId) return;
    const updated = playlist.includes(movieId)
      ? playlist.filter((id) => id !== movieId)
      : [...playlist, movieId];
    try {
      localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(updated));
      setPlaylistError("");
      setPlaylist(updated);
    } catch {
      setPlaylistError("Your browser could not save the playlist.");
    }
  }, [playlist]);

  const value = useMemo(
    () => ({
      ...catalog,
      reloadMovies,
      playlist,
      playlistError,
      togglePlaylist,
    }),
    [catalog, reloadMovies, playlist, playlistError, togglePlaylist]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export default CatalogProvider;
