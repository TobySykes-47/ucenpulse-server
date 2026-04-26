const express = require('express');
const { body, validationResult } = require('express-validator');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/activities:
 *   get:
 *     summary: Get all activities for logged in user
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of activities
 *       401:
 *         description: Unauthorized
 */
router.get('/', async (req, res) => {
    try {
        const activities = await prisma.activity.findMany({
            where: { userId: req.user.userId },
            include: { weatherLog: true },
            orderBy: { date: 'desc' }
        });
        res.json(activities);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch activities.' });
    }
});

/**
 * @swagger
 * /api/activities/{id}:
 *   get:
 *     summary: Get a single activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Activity found
 *       404:
 *         description: Activity not found
 */
router.get('/:id', async (req, res) => {
    try {
        const activity = await prisma.activity.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId },
            include: { weatherLog: true }
        });
        if (!activity) return res.status(404).json({ error: 'Activity not found.' });
        res.json(activity);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch activity.' });
    }
});

/**
 * @swagger
 * /api/activities:
 *   post:
 *     summary: Create a new activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, durationMins]
 *             properties:
 *               type:
 *                 type: string
 *               durationMins:
 *                 type: integer
 *               distanceKm:
 *                 type: number
 *               caloriesBurned:
 *                 type: integer
 *               date:
 *                 type: string
 *                 format: date-time
 *               lat:
 *                 type: number
 *               lon:
 *                 type: number
 *     responses:
 *       201:
 *         description: Activity created
 *       400:
 *         description: Validation error
 */
router.post('/', [
    body('type').notEmpty().withMessage('Activity type is required'),
    body('durationMins').isInt({ min: 1 }).withMessage('Duration must be a positive integer'),
    body('distanceKm').optional().isFloat({ min: 0 }),
    body('caloriesBurned').optional().isInt({ min: 0 }),
    body('date').optional().isISO8601()
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { type, durationMins, distanceKm, caloriesBurned, date, lat, lon } = req.body;

    try {
        const activity = await prisma.activity.create({
            data: {
                userId: req.user.userId,
                type,
                durationMins,
                distanceKm: distanceKm || null,
                caloriesBurned: caloriesBurned || null,
                date: date ? new Date(date) : new Date()
            }
        });

        if (lat && lon) {
            try {
                const weatherService = require('../services/weatherService');
                const weather = await weatherService.fetchWeather(lat, lon);
                if (weather) {
                    await prisma.weatherLog.create({
                        data: {
                            activityId: activity.id,
                            tempC: weather.tempC,
                            condition: weather.condition,
                            humidity: weather.humidity,
                            windSpeed: weather.windSpeed
                        }
                    });
                    await prisma.activity.update({
                        where: { id: activity.id },
                        data: { weatherSnapshot: JSON.stringify(weather) }
                    });
                }
            } catch (weatherErr) {
                console.error('Weather fetch failed:', weatherErr.message);
            }
        }

        const fullActivity = await prisma.activity.findFirst({
            where: { id: activity.id },
            include: { weatherLog: true }
        });

        res.status(201).json(fullActivity);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create activity.' });
    }
});

/**
 * @swagger
 * /api/activities/{id}:
 *   put:
 *     summary: Update an activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               durationMins:
 *                 type: integer
 *               distanceKm:
 *                 type: number
 *               caloriesBurned:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Activity updated
 *       404:
 *         description: Activity not found
 */
router.put('/:id', [
    body('type').optional().notEmpty(),
    body('durationMins').optional().isInt({ min: 1 }),
    body('distanceKm').optional().isFloat({ min: 0 }),
    body('caloriesBurned').optional().isInt({ min: 0 }),
    body('date').optional().isISO8601()
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const existing = await prisma.activity.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Activity not found.' });

        const { type, durationMins, distanceKm, caloriesBurned, date } = req.body;

        const updated = await prisma.activity.update({
            where: { id: parseInt(req.params.id) },
            data: {
                ...(type && { type }),
                ...(durationMins && { durationMins }),
                ...(distanceKm !== undefined && { distanceKm }),
                ...(caloriesBurned !== undefined && { caloriesBurned }),
                ...(date && { date: new Date(date) })
            },
            include: { weatherLog: true }
        });

        res.json(updated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update activity.' });
    }
});

/**
 * @swagger
 * /api/activities/{id}:
 *   delete:
 *     summary: Delete an activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Activity deleted
 *       404:
 *         description: Activity not found
 */
router.delete('/:id', async (req, res) => {
    try {
        const existing = await prisma.activity.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Activity not found.' });

        await prisma.weatherLog.deleteMany({ where: { activityId: parseInt(req.params.id) } });
        await prisma.activity.delete({ where: { id: parseInt(req.params.id) } });

        res.json({ message: 'Activity deleted successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete activity.' });
    }
});

module.exports = router;