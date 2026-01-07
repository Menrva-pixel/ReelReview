const axios = require('axios');
require('dotenv').config();

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

const tmdb = axios.create({
  baseURL: BASE_URL,
  params: {
    api_key: TMDB_API_KEY,
    language: 'en-US'
  }
});

// Cache movie in database
const cacheMovie = async (movieData) => {
  try {
    const pool = require('../db');
    const result = await pool.query(
      `INSERT INTO movies 
      (tmdb_id, title, overview, release_date, poster_path, backdrop_path, vote_average) 
      VALUES ($1, $2, $3, $4, $5, $6, $7) 
      ON CONFLICT (tmdb_id) DO UPDATE SET 
      title = EXCLUDED.title,
      overview = EXCLUDED.overview,
      vote_average = EXCLUDED.vote_average
      RETURNING *`,
      [
        movieData.id,
        movieData.title,
        movieData.overview,
        movieData.release_date,
        movieData.poster_path,
        movieData.backdrop_path,
        movieData.vote_average
      ]
    );
    return result.rows[0];
  } catch (err) {
    console.error('Cache error:', err.message);
    throw err;
  }
};

// Get popular movies
exports.getPopularMovies = async (page = 1) => {
  try {
    const response = await tmdb.get('/movie/popular', {
      params: { page }
    });
    
    // Cache each movie
    for (const movie of response.data.results) {
      await cacheMovie(movie);
    }
    
    return response.data;
  } catch (err) {
    console.error('TMDB API error:', err.message);
    throw err;
  }
};

// Search movies
exports.searchMovies = async (query, page = 1) => {
  try {
    const response = await tmdb.get('/search/movie', {
      params: { query, page }
    });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Get movie details
exports.getMovieDetails = async (tmdbId) => {
  try {
    const response = await tmdb.get(`/movie/${tmdbId}`);
    const cachedMovie = await cacheMovie(response.data);
    return cachedMovie;
  } catch (err) {
    throw err;
  }
};