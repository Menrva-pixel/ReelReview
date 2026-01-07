const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Add to favorites
router.post('/:movieId', auth, async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.movieId);
    const userId = req.user.id;
    
    // Get database movie_id
    const movie = await pool.query(
      'SELECT id FROM movies WHERE tmdb_id = $1',
      [tmdbId]
    );
    
    if (movie.rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    const dbMovieId = movie.rows[0].id;
    
    const favorite = await pool.query(
      `INSERT INTO favorites (user_id, movie_id) 
       VALUES ($1, $2) 
       ON CONFLICT (user_id, movie_id) DO NOTHING 
       RETURNING *`,
      [userId, dbMovieId]
    );
    
    res.status(201).json(favorite.rows[0] || { message: 'Already in favorites' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Remove from favorites
router.delete('/:movieId', auth, async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.movieId);
    const userId = req.user.id;
    
    const movie = await pool.query(
      'SELECT id FROM movies WHERE tmdb_id = $1',
      [tmdbId]
    );
    
    if (movie.rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    const dbMovieId = movie.rows[0].id;
    
    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND movie_id = $2',
      [userId, dbMovieId]
    );
    
    res.json({ message: 'Removed from favorites' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user favorites
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const favorites = await pool.query(
      `SELECT m.*, f.created_at as favorited_at 
       FROM favorites f 
       JOIN movies m ON f.movie_id = m.id 
       WHERE f.user_id = $1 
       ORDER BY f.created_at DESC`,
      [userId]
    );
    
    res.json(favorites.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;