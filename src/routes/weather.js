const express = require('express');
const authMiddleware = require('../middleware/auth');
const weatherService = require('../services/weatherService');

const router = express.Router();

router.use(authMiddleware);

// GET /api/weather/current?lat=&lon=
router.get('/current', async (req, res) => {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
        return res.status(400).json({ error: 'lat and lon query parameters are required.' });
    }

    try {
        const weather = await weatherService.fetchWeather(lat, lon);
        res.json(weather);
    } catch (err) {
        console.error('Weather error:', err.message);
        res.status(502).json({ error: 'Failed to fetch weather data.', detail: err.message });
    }
});

module.exports = router;