
import { useEffect, useState } from "react";
import {
  getHomeMovies,
  searchMovie,
} from "./services/api";
import "./App.css";

const IMAGE_BASE = "https://image.tmdb.org/t/p/";

function MovieCard({ movie, onClick }) {
  return (
    <div className="movie-card" onClick={() => onClick(movie)}>
      <img
        src={movie.poster_url || "/placeholder.png"}
        alt={movie.title}
        loading="lazy"
      />
      <div className="movie-overlay">
        <h3>{movie.title}</h3>
        <span>⭐ {movie.vote_average?.toFixed(1) || "N/A"}</span>
      </div>
    </div>
  );
}

function MovieRow({ title, movies, onMovieClick, zoomEnabled = true }) {
  if (!movies?.length) return null;

  return (
    <section className={`movie-section${zoomEnabled ? " zoom-enabled" : ""}`}>
      <h2>{title}</h2>
      <div className="movie-row">
        {movies.map((movie) => (
          <MovieCard
            key={movie.tmdb_id}
            movie={movie}
            onClick={onMovieClick}
          />
        ))}
      </div>
    </section>
  );
}

function App() {
  const [popular, setPopular] = useState([]);
  const [trending, setTrending] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [homeZoomEnabled, setHomeZoomEnabled] = useState(true);

  useEffect(() => {
    async function loadMovies() {
      const [popularResult, trendingResult] = await Promise.allSettled([
        getHomeMovies("popular", 24),
        getHomeMovies("trending", 24),
      ]);

      if (popularResult.status === "fulfilled") {
        setPopular(popularResult.value);
      } else {
        console.error(popularResult.reason);
      }

      if (trendingResult.status === "fulfilled") {
        setTrending(trendingResult.value);
      } else {
        console.error(trendingResult.reason);
      }

      if (
        popularResult.status === "rejected" &&
        trendingResult.status === "rejected"
      ) {
        setError("Unable to load movies. Please check your backend.");
      } else if (
        popularResult.status === "rejected" ||
        trendingResult.status === "rejected"
      ) {
        setError("Some movie lists couldn't be loaded. Please try again.");
      } else {
        setError("");
      }
    }

    loadMovies();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!search.trim()) return;

    setLoading(true);
    setError("");
    setResults(null);
    setSelectedMovie(null);

    try {
      const data = await searchMovie(search.trim());
      setResults(data);
      setSelectedMovie(data.movie_details);
    } catch (err) {
      setError("Movie not found or something went wrong.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openMovie = async (movie) => {
    setSearch(movie.title);
    setLoading(true);
    setError("");
    setResults(null);

    try {
      const data = await searchMovie(movie.title);
      setResults(data);
      setSelectedMovie(data.movie_details);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError("Unable to load movie details.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetHome = () => {
    setResults(null);
    setSelectedMovie(null);
    setSearch("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const heroMovie = selectedMovie || trending[0] || popular[0];

  const getImage = (path, size = "original") => {
    if (!path) return "";
    return `${IMAGE_BASE}${size}${path}`;
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand" onClick={resetHome}>
          CINE<span>VERSE</span>
        </div>

        <div className="nav-links">
          <button onClick={resetHome}>Home</button>
          <button onClick={() => {
            document.getElementById("trending")?.scrollIntoView({ behavior: "smooth" });
          }}>Trending</button>
          <button onClick={() => {
            document.getElementById("popular")?.scrollIntoView({ behavior: "smooth" });
          }}>Popular</button>
        </div>

        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search movies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>
      </nav>

      {selectedMovie ? (
        <section
          className="hero selected-hero"
          style={{
            backgroundImage: `linear-gradient(to right, #080808 15%, rgba(8,8,8,.75) 55%, rgba(8,8,8,.2)), linear-gradient(to top, #080808, transparent 60%), url(${getImage(selectedMovie.backdrop_url)})`,
          }}
        >
          <div className="hero-content">
            <span className="eyebrow">YOUR MOVIE SELECTION</span>
            <h1>{selectedMovie.title}</h1>
            <div className="movie-meta">
              <span>{selectedMovie.release_date?.slice(0, 4) || "N/A"}</span>
              <span>⭐ {selectedMovie.vote_average?.toFixed(1) || "N/A"}</span>
            </div>
            <p>{selectedMovie.overview || "No description available."}</p>
            <button className="primary-btn" onClick={resetHome}>
              ← Back to Home
            </button>
          </div>
        </section>
      ) : heroMovie ? (
        <section
          className="hero"
          style={{
            backgroundImage: `linear-gradient(to right, #080808 12%, rgba(8,8,8,.7) 55%, rgba(8,8,8,.15)), linear-gradient(to top, #080808, transparent 60%), url(${getImage(heroMovie.backdrop_url)})`,
          }}
        >
          <div className="hero-content">
            <span className="eyebrow">CINEVERSE ORIGINAL EXPERIENCE</span>
            <h1>{heroMovie.title}</h1>
            <p>
              Discover your next favourite movie. Explore trending titles
              and find films you'll love.
            </p>
            <button
              className="primary-btn"
              onClick={() => openMovie(heroMovie)}
            >
              Explore Movie
            </button>
          </div>
        </section>
      ) : null}

      <main className="content">
        {error && <p className="error-message">{error}</p>}
        {loading && <p className="loading-message">Finding your movies...</p>}

        {results ? (
          <>
            <MovieRow
              title="Similar Movies"
              movies={results.tfidf_recommendations.map((item) => ({
                ...item.tmdb,
                title: item.title,
                score: item.score,
              })).filter((movie) => movie.tmdb_id)}
              onMovieClick={openMovie}
            />

            <MovieRow
              title="Genre-Based Recommendations"
              movies={results.genre_recommendations}
              onMovieClick={openMovie}
            />
          </>
        ) : (
          <>
            <div className="home-controls">
              <button
                className="zoom-toggle"
                type="button"
                aria-pressed={homeZoomEnabled}
                onClick={() => setHomeZoomEnabled((enabled) => !enabled)}
              >
                Hover zoom: {homeZoomEnabled ? "On" : "Off"}
              </button>
            </div>
            <div id="trending">
              <MovieRow
                title="Trending Now"
                movies={trending}
                onMovieClick={openMovie}
                zoomEnabled={homeZoomEnabled}
              />
            </div>

            <div id="popular">
              <MovieRow
                title="Popular on Cineverse"
                movies={popular}
                onMovieClick={openMovie}
                zoomEnabled={homeZoomEnabled}
              />
            </div>
          </>
        )}
      </main>

      <footer>
        <p>CINEVERSE · Discover stories worth watching.</p>
      </footer>
    </div>
  );
}

export default App;

