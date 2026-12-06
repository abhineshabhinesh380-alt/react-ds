import { useState } from "react";
import { Link } from "react-router-dom";

function Hero({
  movie,
  slideIndex = 0,
  slideCount = 1,
  onSelect,
  onPrevious,
  onNext,
  onPlay,
  onTrailer,
}) {
  const [failedImages, setFailedImages] = useState([]);
  const [failedPreview, setFailedPreview] = useState(false);
  if (!movie) return null;

  const image = [movie.backdrop, movie.poster].find(
    (source) => source && !failedImages.includes(source)
  );
  const preview = !failedPreview && /\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(movie.trailerUrl || "")
    ? movie.trailerUrl
    : "";
  const rating = String(movie.rating || "").replace(/[★⭐]/g, "").trim();
  return (
    <section
      className="featured-hero"
      aria-roledescription="carousel"
      aria-label={`Featured titles, slide ${slideIndex + 1} of ${slideCount}`}
    >
      {preview ? (
        <video
          className="featured-background"
          src={preview}
          poster={image}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          onError={() => setFailedPreview(true)}
        />
      ) : image && (
        <img
          className="featured-background"
          src={image}
          alt=""
          aria-hidden="true"
          onError={() => setFailedImages((failed) => [...failed, image])}
        />
      )}
      <div className="featured-content">
        <div className="featured-kicker"><span>N</span> NOW FEATURED</div>
        <h2>{movie.title}</h2>
        <div className="featured-meta">
          {rating && <span className="rating-badge">★ {rating}</span>}
          {movie.year && <span>{movie.year}</span>}
          <span>{movie.type === "tv" ? "TV Series" : "Movie"}</span>
          {movie.genre && <span>{movie.genre}</span>}
        </div>
        <p>{movie.description || "Discover this title from your library."}</p>
        <div className="featured-actions">
          <button type="button" className="primary-button" onClick={() => onPlay(movie)}>
            ▶ <span>Play</span>
          </button>
          <button type="button" className="secondary-button" onClick={() => onTrailer(movie)}>
            ▷ <span>Watch Trailer</span>
          </button>
          <Link className="info-button" to={`/movie/${movie.id}`}>ⓘ More Info</Link>
        </div>
      </div>
      {slideCount > 1 && (
        <>
          <button type="button" className="hero-carousel-arrow hero-carousel-previous" onClick={onPrevious} aria-label="Previous featured title">‹</button>
          <button type="button" className="hero-carousel-arrow hero-carousel-next" onClick={onNext} aria-label="Next featured title">›</button>
          <div className="hero-carousel-dots" role="group" aria-label="Choose a featured title">
            {Array.from({ length: slideCount }, (_, index) => (
              <button
                key={index}
                type="button"
                className={`hero-carousel-dot${index === slideIndex ? " active" : ""}`}
                onClick={() => onSelect(index)}
                aria-label={`Show featured title ${index + 1}`}
                aria-current={index === slideIndex ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Hero;
