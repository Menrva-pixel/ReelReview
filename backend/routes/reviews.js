const express = require('express');
const pool = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Create review
router.post('/', auth, async (req, res) => {
  try {
    const { movie_id, rating, comment } = req.body;
    const userId = req.user.id;
    
    // Get database movie_id from tmdb_id
    const movie = await pool.query(
      'SELECT id FROM movies WHERE tmdb_id = $1',
      [movie_id]
    );
    
    if (movie.rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    const dbMovieId = movie.rows[0].id;
    
    // Check if user already reviewed this movie
    const existingReview = await pool.query(
      'SELECT * FROM reviews WHERE user_id = $1 AND movie_id = $2',
      [userId, dbMovieId]
    );
    
    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: 'You already reviewed this movie' });
    }
    
    const newReview = await pool.query(
      `INSERT INTO reviews (user_id, movie_id, rating, comment) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *, (SELECT username FROM users WHERE id = $1) as username`,
      [userId, dbMovieId, rating, comment]
    );
    
    res.status(201).json(newReview.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update review
router.put('/:id', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const reviewId = req.params.id;
    const userId = req.user.id;
    
    // Check ownership
    const review = await pool.query(
      'SELECT * FROM reviews WHERE id = $1 AND user_id = $2',
      [reviewId, userId]
    );
    
    if (review.rows.length === 0) {
      return res.status(404).json({ error: 'Review not found or unauthorized' });
    }
    
    const updatedReview = await pool.query(
      `UPDATE reviews 
       SET rating = $1, comment = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 
       RETURNING *`,
      [rating, comment, reviewId]
    );
    
    res.json(updatedReview.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
  try {
    const reviewId = req.params.id;
    const userId = req.user.id;
    
    const result = await pool.query(
      'DELETE FROM reviews WHERE id = $1 AND user_id = $2 RETURNING *',
      [reviewId, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Review not found or unauthorized' });
    }
    
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;