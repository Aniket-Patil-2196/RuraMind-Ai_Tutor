const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

// Auth routes (most logic is client-side via Supabase)
// Example endpoint for getting current user from DB profile
router.get('/me', requireAuth, async (req, res) => {
    res.json({ user: req.user });
});

module.exports = router;
