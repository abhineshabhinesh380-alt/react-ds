import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import api, { normalizeMovie } from "../api";
import CatalogContext from "./catalogContext";
import useAuth from "./useAuth";

const PLAYLIST_STORAGE_KEY = "netflix_my_list";
const LIKES_STORAGE_KEY = "netflix_liked_titles";

function readSavedIds(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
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

function readPlaylist() {
  return readSavedIds(PLAYLIST_STORAGE_KEY);
}

function readLikes() {
  return readSavedIds(LIKES_STORAGE_KEY);
}

async function loadProfileData(userId) {
  const { data } = await api.get("/api/profiles");
  if (!Array.isArray(data)) throw new Error("The profile API returned an invalid response.");
  let profiles = data;
  let savedId = "";
  let migrated = true;
  let likesMigrated = true;
  let storageError = "";
  try {
    savedId = localStorage.getItem("stream_active_profile") || "";
    migrated = localStorage.getItem(`stream_playlist_migrated:${userId}`) === "true";
    likesMigrated = localStorage.getItem(`stream_likes_migrated:${userId}`) === "true";
  } catch {
    storageError = "Your browser could not access saved profile preferences.";
  }
  let selected = profiles.find((profile) => profile._id === savedId) || profiles[0];
  const previousPlaylist = readPlaylist();
  const previousLikes = readLikes();
  let didMigrate = false;
  if (selected && !migrated) {
    for (const movieId of previousPlaylist) {
      await api.post(`/api/profiles/${selected._id}/watchlist`, { movieId, action: "add" });
    }
    didMigrate = true;
    try {
      localStorage.setItem(`stream_playlist_migrated:${userId}`, "true");
    } catch {
      storageError = "Your browser could not save the My List migration status.";
    }
  }
  if (selected && !likesMigrated) {
    for (const movieId of previousLikes) {
      await api.post(`/api/profiles/${selected._id}/likes`, { movieId, action: "like" });
    }
    didMigrate = true;
    try {
      localStorage.setItem(`stream_likes_migrated:${userId}`, "true");
    } catch {
      storageError = "Your browser could not save the profile migration status.";
    }
  }
  if (selected && didMigrate) {
    const { data: refreshedProfiles } = await api.get("/api/profiles");
    profiles = refreshedProfiles;
    selected = profiles.find((profile) => profile._id === selected._id) || profiles[0];
  }
  if (selected) {
    try {
      localStorage.setItem("stream_active_profile", selected._id);
    } catch {
      storageError = "Your browser could not save the selected profile.";
    }
  }
  return { profiles, selected, storageError };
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
  const { user } = useAuth();
  const [catalog, dispatch] = useReducer(catalogReducer, {
    movies: [],
    shuffleId: "",
    loading: true,
    error: "",
  });
  const [playlist, setPlaylist] = useState(readPlaylist);
  const [likes, setLikes] = useState(readLikes);
  const [playlistError, setPlaylistError] = useState("");
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState("");
  const [profileError, setProfileError] = useState("");

  const reloadProfiles = useCallback(async () => {
    if (!user) return [];
    const result = await loadProfileData(user.id);
    setProfiles(result.profiles);
    setActiveProfileId(result.selected?._id || "");
    setPlaylist(result.selected?.watchlist || []);
    setLikes(result.selected?.likedTitles || []);
    setProfileError(result.storageError);
    return result.profiles;
  }, [user]);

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

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadProfileData(user.id)
      .then((result) => {
        if (!active) return;
        setProfiles(result.profiles);
        setActiveProfileId(result.selected?._id || "");
        setPlaylist(result.selected?.watchlist || []);
        setLikes(result.selected?.likedTitles || []);
        setProfileError(result.storageError);
      })
      .catch((error) => {
        if (active) {
          setProfileError(error.response?.data?.message || error.message || "Could not load profiles.");
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const selectProfile = useCallback((profileId) => {
    const selected = profiles.find((profile) => profile._id === profileId);
    if (!selected) return;
    setActiveProfileId(selected._id);
    setPlaylist(selected.watchlist || []);
    setLikes(selected.likedTitles || []);
    try {
      localStorage.setItem("stream_active_profile", selected._id);
    } catch {
      setPlaylistError("Your browser could not save the selected profile.");
    }
  }, [profiles]);

  const toggleLike = useCallback(async (movieId) => {
    if (!movieId) return;
    if (user && activeProfileId) {
      const action = likes.includes(movieId) ? "unlike" : "like";
      try {
        const { data } = await api.post(`/api/profiles/${activeProfileId}/likes`, {
          movieId,
          action,
        });
        setLikes(data.likedTitles);
        setProfiles((current) => current.map((profile) =>
          profile._id === activeProfileId
            ? { ...profile, likedTitles: data.likedTitles }
            : profile
        ));
        setPlaylistError("");
      } catch (error) {
        setPlaylistError(error.response?.data?.message || error.message || "Could not save your like.");
      }
      return;
    }
    const updated = likes.includes(movieId)
      ? likes.filter((id) => id !== movieId)
      : [...likes, movieId];
    try {
      localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(updated));
      setPlaylistError("");
      setLikes(updated);
    } catch {
      setPlaylistError("Your browser could not save your likes.");
    }
  }, [activeProfileId, likes, user]);

  const togglePlaylist = useCallback(async (movieId) => {
    if (!movieId) return;
    if (user && activeProfileId) {
      const action = playlist.includes(movieId) ? "remove" : "add";
      try {
        const { data } = await api.post(`/api/profiles/${activeProfileId}/watchlist`, {
          movieId,
          action,
        });
        setPlaylist(data.watchlist);
        setProfiles((current) => current.map((profile) =>
          profile._id === activeProfileId
            ? { ...profile, watchlist: data.watchlist }
            : profile
        ));
        setPlaylistError("");
      } catch (error) {
        setPlaylistError(error.response?.data?.message || error.message || "Could not update My List.");
      }
      return;
    }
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
  }, [activeProfileId, playlist, user]);

  const clearPlaylistError = useCallback(() => setPlaylistError(""), []);

  const value = useMemo(
    () => ({
      ...catalog,
      reloadMovies,
      playlist,
      likes,
      playlistError,
      clearPlaylistError,
      togglePlaylist,
      toggleLike,
      profiles,
      activeProfileId,
      profileError,
      reloadProfiles,
      selectProfile,
    }),
    [
      catalog,
      reloadMovies,
      playlist,
      likes,
      playlistError,
      clearPlaylistError,
      togglePlaylist,
      toggleLike,
      profiles,
      activeProfileId,
      profileError,
      reloadProfiles,
      selectProfile,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export default CatalogProvider;
