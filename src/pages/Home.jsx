import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import GameCard from "../components/GameCard";
import DailyBanner from "../components/DailyBanner";
import { games } from "../data/games";
import { allCategories, inCategory } from "../data/gameCategories";
import Seo from "../seo/Seo";
import { gameListSchema, organizationSchema, websiteSchema } from "../seo/schema";
import { SITE_DESCRIPTION } from "../seo/site";
import { DAILY_COUNT } from "../platform/daily";

const categories = ["All", ...allCategories(games)];

const PAGE_SIZE = 20;
const count = (cat) => games.filter((g) => inCategory(g, cat)).length;

export default function Home() {
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  // The prerendered HTML keeps the fixed order; a visitor's browser shuffles it once after loading, so hydration still matches.
  const [order, setOrder] = useState(games);
  useEffect(() => {
    const a = [...games];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
  }, []);

  const matches = order.filter((g) => (inCategory(g, cat)) && g.title.toLowerCase().includes(query.toLowerCase()));
  const shown = matches.slice(0, visible);
  const changeCat = (c) => {
    setCat(c);
    setVisible(PAGE_SIZE);
  };

  return (
    <>
      <Seo
        title="Game8Arena — Free Online Puzzle Games, No Download"
        fullTitle
        description={SITE_DESCRIPTION}
        path="/"
        jsonLd={[websiteSchema(), organizationSchema(), gameListSchema(games)]}
      />
      <section className="hero">
        <h1 className="hero-title">Free Online Puzzle Games</h1>
        <p className="hero-slogan">
          Pick a game. <span>Press start.</span>
        </p>
        <p>Logic puzzles, brain teasers and memory games. No download, no sign-up. Play on phone or desktop.</p>
      </section>

      <div className="home-layout">
        <div className="home-main">
          <h2 className="section-title">All games</h2>
          <section className="toolbar">
            <div className="chips">
              {categories.map((c) => (
                <button key={c} className={c === cat ? "chip active" : "chip"} aria-pressed={c === cat} onClick={() => changeCat(c)}>
                  {c}
                </button>
              ))}
            </div>
            <input type="search" aria-label="Search games" placeholder="Search games…" value={query} onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }} />
          </section>

          <section className="grid" aria-label="Games">
            {shown.map((g, i) => (
              <GameCard key={g.id} game={g} index={i} />
            ))}
            {shown.length === 0 && <p className="empty">No games found.</p>}
          </section>
          {matches.length > visible && (
            <div className="load-more">
              <button type="button" className="chip" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                Load more games ({matches.length - visible} left)
              </button>
            </div>
          )}
        </div>

        <aside className="home-side">
          <DailyBanner />
        </aside>
      </div>

      <section className="home-about" aria-labelledby="home-about-h">
        <h2 id="home-about-h">Free puzzle games you can play in your browser</h2>
        <p>
          Game8Arena is a small collection of {games.length} free browser games, run by one person. Most are single-player puzzles:{" "}
          {count("Puzzle")} puzzle games such as Arrow Escape, Box Escape and Pipe Connect, plus logic games like Sudoku, Minesweeper and
          Code Breaker, a word game, a memory game and Solitaire. Nothing needs a download or an account, and every game works with touch
          controls on a phone as well as a keyboard or mouse on a desktop.
        </p>
        <p>
          Most puzzle games have numbered levels that start easy and get harder gradually, with a limited number of lives, hints and undos
          on each level. Levels are generated from a seed, so the daily challenge gives everyone the same board on the same day. It picks{" "}
          {DAILY_COUNT} games each day, and finishing all of them extends your streak.
        </p>
        <p>
          {count("Multiplayer")} games are made for playing with other people online, including Tic Tac Toe, Bingo Royale, Tambola, Mafia
          Hunt and Undercover. They are for fun only and involve no money or prizes. Your progress, best scores and settings are saved in
          your browser on your own device, so clearing site data or switching browsers starts you from scratch.
        </p>
        <p>
          Not sure where to begin? Open a game&apos;s page for its rules, how its difficulty scales and strategy tips, or read the{" "}
          <Link to="/blogs">blog guides</Link>. To learn who runs the site and how it is tested, see the <Link to="/about">about page</Link>.
        </p>
      </section>
    </>
  );
}
