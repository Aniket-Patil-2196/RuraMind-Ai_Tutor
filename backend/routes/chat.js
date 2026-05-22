const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, async (req, res) => {
    res.json({ message: "Chat routes" });
});

module.exports = router;
