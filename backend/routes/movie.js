const express = require('express');
const pool = require('../db');
const tmdb = require('../services/tmdb');
const auth = require('../middleware/auth');
const router = express.Router();

// Get popular movies from TMDB
router.get('/popular', async (req, res) => {
  try {
    const page = req.query.page || 1;
    const data = await tmdb.getPopularMovies(page);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Search movies
router.get('/search', async (req, res) => {
  try {
    const { query, page = 1 } = req.query;
    const data = await tmdb.searchMovies(query, page);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get movie details
router.get('/:id', async (req, res) => {
  try {
    const movieId = parseInt(req.params.id);
    const movie = await tmdb.getMovieDetails(movieId);
    
    // Get reviews for this movie
    const reviews = await pool.query(
      `SELECT r.*, u.username 
       FROM reviews r 
       JOIN users u ON r.user_id = u.id 
       WHERE r.movie_id = (SELECT id FROM movies WHERE tmdb_id = $1)
       ORDER BY r.created_at DESC`,
      [movieId]
    );
    
    res.json({
      ...movie,
      reviews: reviews.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;