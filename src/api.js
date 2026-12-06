import axios from "axios";

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, ""),
  timeout: 10000,
  withCredentials: true,
});

export function normalizeMovie(movie) {
  const rawType = String(movie.type || movie.mediaType || "").toLowerCase();
  const poster = safeMediaUrl(movie.poster) || safeMediaUrl(movie.cover);
  const thumbnail = safeMediaUrl(movie.thumbnail) || poster;
  const genres = Array.isArray(movie.genres) && movie.genres.length
    ? movie.genres.map((g) => String(g).trim()).filter(Boolean)
    : typeof movie.genre === "string"
      ? movie.genre.split(/[•,]/).map((g) => g.trim()).filter(Boolean)
      : [];
  const genre = typeof movie.genre === "string" && movie.genre.trim()
    ? movie.genre.trim()
    : genres.join(", ");
  return {
    ...movie,
    id: String(movie._id || movie.id || ""),
    title: movie.title || movie.name || "Untitled",
    description: [
      movie.description,
      movie.dese,
      movie.synopsis,
      movie.overview,
      movie.plot,
      movie.summary,
      movie.desc,
    ].find((value) => typeof value === "string" && value.trim())?.trim() || "",
    poster,
    thumbnail,
    backdrop:
      safeMediaUrl(movie.backdrop) ||
      safeMediaUrl(movie.cover) ||
      poster,
    genre,
    genres,
    type: /^(tv|series|show)/.test(rawType) ? "tv" : "movie",
    quality: movie.quality || movie.videoQuality || "",
    isTrending: Boolean(movie.isTrending ?? movie.trending),
    recentlyAdded: typeof movie.recentlyAdded === "boolean" ? movie.recentlyAdded : undefined,
    rank: Number.isFinite(Number(movie.rank)) ? Number(movie.rank) : undefined,
    videoUrl: safeMediaUrl(movie.videoUrl || movie.video),
    trailerUrl: safeMediaUrl(movie.trailerUrl || movie.trailer),
  };
}

export function safeMediaUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  if (/^(nil|null|undefined|none|n\/a)$/i.test(value.trim())) return "";
  try {
    const url = new URL(value.trim(), window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export default api;
