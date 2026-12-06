import { useEffect, useState } from "react";
import "./home.css";

const HERO_GAME = {
  id: "squid-game",
  title: "Squid Game: Unleashed",
  genre: "Action · Multiplayer · Survival",
  rating: "16+",
  description:
    "Prepare for fast, heart-pounding action and brutal competition in this multiplayer party royale inspired by the hit Netflix series.",
  accent: "linear-gradient(125deg, #9f1239 0%, #4c0519 45%, #09090b 100%)",
  playable: "redlight",
};

const GAME_SHELVES = [
  {
    title: "Play Now in Browser",
    games: [
      {
        id: "squid-game",
        title: "Squid Game: Red Light, Green Light",
        genre: "Action · Reflex",
        rating: "16+",
        badge: "PLAYABLE",
        description: "Tap Sprint during Green Light and freeze before Red Light catches you.",
        accent: "linear-gradient(135deg, #be123c 0%, #111827 100%)",
        playable: "redlight",
      },
      {
        id: "netflix-trivia",
        title: "Netflix Originals Trivia",
        genre: "Quiz · Trivia",
        rating: "7+",
        badge: "PLAYABLE",
        description: "Test your knowledge across Stranger Things, Money Heist, Squid Game, and Leo.",
        accent: "linear-gradient(135deg, #b91c1c 0%, #18181b 100%)",
        playable: "trivia",
      },
      {
        id: "memory-match",
        title: "Stranger Things: Mind Match",
        genre: "Puzzle · Memory",
        rating: "12+",
        badge: "PLAYABLE",
        description: "Flip and match all 6 Upside Down symbol pairs in as few moves as possible.",
        accent: "linear-gradient(135deg, #4338ca 0%, #09090b 100%)",
        playable: "memory",
      },
    ],
  },
  {
    title: "Popular Netflix Games",
    games: [
      {
        id: "gta-sa",
        title: "GTA: San Andreas",
        genre: "Open World · Action",
        rating: "18+",
        badge: "N GAMES",
        description: "Take control of the streets across Los Santos, San Fierro, and Las Venturas.",
        accent: "linear-gradient(135deg, #d97706 0%, #18181b 100%)",
      },
      {
        id: "money-heist",
        title: "Money Heist: Ultimate Choice",
        genre: "Interactive Story",
        rating: "16+",
        badge: "N GAMES",
        description: "Join the Professor's crew and make split-second decisions during the heist.",
        accent: "linear-gradient(135deg, #dc2626 0%, #09090b 100%)",
      },
      {
        id: "oxenfree",
        title: "OXENFREE II: Lost Signals",
        genre: "Narrative · Mystery",
        rating: "12+",
        badge: "N GAMES",
        description: "Tune into mysterious radio frequencies and uncover supernatural secrets.",
        accent: "linear-gradient(135deg, #0d9488 0%, #0f172a 100%)",
      },
      {
        id: "sonic-prime",
        title: "Sonic Prime Dash",
        genre: "Arcade · Runner",
        rating: "7+",
        badge: "N GAMES",
        description: "Race through vibrant shatterverse courses at supersonic speed.",
        accent: "linear-gradient(135deg, #2563eb 0%, #1e1b4b 100%)",
      },
    ],
  },
  {
    title: "Family & Casual",
    games: [
      {
        id: "bloons",
        title: "Bloons TD 6",
        genre: "Strategy · Tower Defense",
        rating: "7+",
        badge: "N GAMES",
        description: "Craft your perfect defense with monkey towers, upgrades, and heroes.",
        accent: "linear-gradient(135deg, #15803d 0%, #052e16 100%)",
      },
      {
        id: "cut-the-rope",
        title: "Cut the Rope Daily",
        genre: "Puzzle · Physics",
        rating: "All",
        badge: "N GAMES",
        description: "Solve a brand-new physics puzzle every day to feed Om Nom candy.",
        accent: "linear-gradient(135deg, #0284c7 0%, #0c4a6e 100%)",
      },
      {
        id: "chess",
        title: "The Queen's Gambit Chess",
        genre: "Board · Strategy",
        rating: "7+",
        badge: "N GAMES",
        description: "Learn openings, solve puzzles, and play matches inspired by Beth Harmon.",
        accent: "linear-gradient(135deg, #52525b 0%, #09090b 100%)",
      },
    ],
  },
];

const TRIVIA_QUESTIONS = [
  {
    q: "In Money Heist, what city name does the leader go by?",
    options: ["Berlin", "The Professor", "Tokyo", "Denver"],
    answer: 1,
  },
  {
    q: "What is the name of the parallel dimension in Stranger Things?",
    options: ["The Void", "The Nether", "The Upside Down", "Shadow World"],
    answer: 2,
  },
  {
    q: "In Squid Game, how many players start the competition?",
    options: ["100", "256", "456", "500"],
    answer: 2,
  },
  {
    q: "Which actor plays the lead role in Leo (2023)?",
    options: ["Vijay", "Suriya", "Vikram", "Ajith"],
    answer: 0,
  },
];

const MEMORY_SYMBOLS = ["🔺", "⭕", "⬛", "⚡", "🎬", "👑"];

function RedLightGame() {
  const [light, setLight] = useState("green");
  const [distance, setDistance] = useState(0);
  const [status, setStatus] = useState("playing");

  useEffect(() => {
    if (status !== "playing") return undefined;
    const delay = light === "green" ? 1400 : 1100;
    const timer = window.setTimeout(() => {
      setLight((prev) => (prev === "green" ? "red" : "green"));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [light, status]);

  function sprint() {
    if (status !== "playing") return;
    if (light === "red") {
      setStatus("eliminated");
      return;
    }
    const next = distance + 10;
    setDistance(next);
    if (next >= 100) setStatus("won");
  }

  function reset() {
    setDistance(0);
    setLight("green");
    setStatus("playing");
  }

  return (
    <div style={{ display: "grid", gap: "14px", marginTop: "12px" }}>
      <div
        style={{
          padding: "14px",
          borderRadius: "6px",
          textAlign: "center",
          fontWeight: 800,
          letterSpacing: "0.08em",
          background: light === "green" ? "rgba(22,163,74,0.22)" : "rgba(220,38,38,0.25)",
          border: `1px solid ${light === "green" ? "#22c55e" : "#ef4444"}`,
          color: light === "green" ? "#86efac" : "#fca5a5",
        }}
      >
        {status === "playing" && (light === "green" ? "GREEN LIGHT — SPRINT!" : "RED LIGHT — FREEZE!")}
        {status === "won" && "YOU CROSSED THE FINISH LINE!"}
        {status === "eliminated" && "ELIMINATED! YOU MOVED ON RED LIGHT."}
      </div>
      <div style={{ background: "#27272a", borderRadius: "999px", height: "12px", overflow: "hidden" }}>
        <div style={{ width: `${distance}%`, height: "100%", background: "#e50914", transition: "width 0.15s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#d4d4d4" }}>
        <span>Progress: {distance}%</span>
        <span>Goal: 100%</span>
      </div>
      {status === "playing" ? (
        <button type="button" className="primary-button" onClick={sprint}>
          Sprint (+10%)
        </button>
      ) : (
        <button type="button" className="primary-button" onClick={reset}>
          Play Again
        </button>
      )}
    </div>
  );
}

function TriviaGame() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  function choose(optionIdx) {
    if (optionIdx === TRIVIA_QUESTIONS[index].answer) {
      setScore((s) => s + 1);
    }
    if (index + 1 >= TRIVIA_QUESTIONS.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function reset() {
    setIndex(0);
    setScore(0);
    setDone(false);
  }

  if (done) {
    return (
      <div style={{ display: "grid", gap: "12px", marginTop: "12px" }}>
        <p style={{ fontSize: "16px", fontWeight: 700, margin: 0 }}>
          Final Score: {score} / {TRIVIA_QUESTIONS.length}
        </p>
        <button type="button" className="primary-button" onClick={reset}>Play Again</button>
      </div>
    );
  }

  const current = TRIVIA_QUESTIONS[index];
  return (
    <div style={{ display: "grid", gap: "10px", marginTop: "12px" }}>
      <small style={{ color: "#a3a3a3" }}>
        Question {index + 1} of {TRIVIA_QUESTIONS.length} · Score: {score}
      </small>
      <p style={{ margin: 0, fontWeight: 600 }}>{current.q}</p>
      <div style={{ display: "grid", gap: "8px" }}>
        {current.options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            className="secondary-button"
            style={{ textAlign: "left" }}
            onClick={() => choose(idx)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function buildShuffledCards() {
  return [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]
    .sort(() => Math.random() - 0.5)
    .map((symbol, idx) => ({ id: idx, symbol, matched: false }));
}

function MemoryGame() {
  const [cards, setCards] = useState(buildShuffledCards);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);

  function flipCard(idx) {
    if (flipped.length === 2 || flipped.includes(idx) || cards[idx].matched) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (cards[a].symbol === cards[b].symbol) {
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        setFlipped([]);
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  }

  const allMatched = cards.every((c) => c.matched);

  return (
    <div style={{ display: "grid", gap: "12px", marginTop: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#d4d4d4" }}>
        <span>Moves: {moves}</span>
        <span>{allMatched ? "All Pairs Matched!" : "Find all 6 pairs"}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
        {cards.map((card, idx) => {
          const revealed = card.matched || flipped.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flipCard(idx)}
              style={{
                height: "54px",
                borderRadius: "6px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: revealed ? "#27272a" : "#e50914",
                color: "#fff",
                fontSize: "22px",
                cursor: "pointer",
              }}
            >
              {revealed ? card.symbol : "?"}
            </button>
          );
        })}
      </div>
      {allMatched && (
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setCards(buildShuffledCards());
            setFlipped([]);
            setMoves(0);
          }}
        >
          Play Again
        </button>
      )}
    </div>
  );
}

function Games() {
  const [selectedGame, setSelectedGame] = useState(null);

  return (
    <div className="home-page">
      <section
        className="featured-hero"
        style={{ background: HERO_GAME.accent, minHeight: "360px", paddingBottom: "48px" }}
      >
        <div className="featured-content">
          <span className="eyebrow" style={{ letterSpacing: "0.22em" }}>N GAMES · INCLUDED WITH MEMBERSHIP</span>
          <h1 style={{ margin: "10px 0 12px" }}>{HERO_GAME.title}</h1>
          <p className="featured-description">{HERO_GAME.description}</p>
          <div className="featured-actions" style={{ marginTop: "18px" }}>
            <button
              type="button"
              className="primary-button"
              onClick={() => setSelectedGame(HERO_GAME)}
            >
              ▶ Play Now
            </button>
          </div>
        </div>
      </section>

      <div className="home-shelves" style={{ marginTop: 0, paddingTop: "24px" }}>
        {GAME_SHELVES.map((shelf) => (
          <section className="movie-shelf" key={shelf.title}>
            <h2>{shelf.title}</h2>
            <div className="movie-shelf-track">
              {shelf.games.map((game) => (
                <article
                  key={game.id}
                  className="movie-card"
                  style={{
                    minWidth: "240px",
                    maxWidth: "260px",
                    background: game.accent,
                    minHeight: "220px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "16px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.14)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <span className="eyebrow" style={{ margin: 0 }}>{game.badge}</span>
                      <span style={{ fontSize: "11px", color: "#e5e5e5", border: "1px solid rgba(255,255,255,0.3)", padding: "1px 6px", borderRadius: "3px" }}>
                        {game.rating}
                      </span>
                    </div>
                    <h3 style={{ margin: "0 0 6px", color: "#fff", fontSize: "17px" }}>{game.title}</h3>
                    <small style={{ display: "block", color: "#d4d4d4", marginBottom: "8px" }}>{game.genre}</small>
                    <p style={{ margin: 0, color: "#e5e5e5", fontSize: "12px", lineHeight: 1.45 }}>
                      {game.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    style={{ marginTop: "14px", padding: "8px 12px", fontSize: "13px", width: "100%" }}
                    onClick={() => setSelectedGame(game)}
                  >
                    {game.playable ? "▶ Play in Browser" : "View Game"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      {selectedGame && (
        <div className="player-notice" role="dialog" aria-modal="true" aria-label={selectedGame.title}>
          <div className="player-notice-content">
            <button type="button" className="media-close" onClick={() => setSelectedGame(null)} aria-label="Close">×</button>
            <span className="eyebrow">{selectedGame.badge || "NETFLIX GAMES"}</span>
            <h3 style={{ margin: "6px 0 6px" }}>{selectedGame.title}</h3>
            <p style={{ color: "#cfcfcf", margin: "0 0 10px", fontSize: "13px" }}>{selectedGame.description}</p>
            {selectedGame.playable === "redlight" && <RedLightGame />}
            {selectedGame.playable === "trivia" && <TriviaGame />}
            {selectedGame.playable === "memory" && <MemoryGame />}
            {!selectedGame.playable && (
              <p style={{ color: "#a3a3a3", fontSize: "13px", marginTop: "12px" }}>
                Included ad-free with your Netflix membership. Available on mobile &amp; supported devices.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Games;
