
const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

// Reusable API request function
async function fetchAPI(endpoint) {
  const response = await fetch(`${BASE_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  return response.json();
}

// Fetch home page movies
export const getHomeMovies = (category = "popular", limit = 24) => {
  return fetchAPI(
    `/home?category=${encodeURIComponent(category)}&limit=${limit}`
  );
};

// Search movie + get both recommendation lists
export const searchMovie = (query, tfidfTopN = 12, genreLimit = 12) => {
  return fetchAPI(
    `/movie/search?query=${encodeURIComponent(query)}&tfidf_top_n=${tfidfTopN}&genre_limit=${genreLimit}`
  );
};

// Get genre recommendations
export const getGenreRecommendations = (tmdbId, limit = 18) => {
  return fetchAPI(
    `/recommend/genre?tmdb_id=${tmdbId}&limit=${limit}`
  );
};

// Get TF-IDF recommendations
export const getTfidfRecommendations = (title, topN = 10) => {
  return fetchAPI(
    `/recommend/tfidf?title=${encodeURIComponent(title)}&top_n=${topN}`
  );
};
