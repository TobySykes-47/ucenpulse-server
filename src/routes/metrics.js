const express = require('express');
const { body, validationResult } = require('express-validator');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// GET /api/metrics
router.get('/', async (req, res) => {
    try {
        const metrics = await prisma.metric.findMany({
            where: { userId: req.user.userId },
            orderBy: { recordedAt: 'desc' }
        });
        res.json(metrics);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch metrics.' });
    }
});

// GET /api/metrics/:id
router.get('/:id', async (req, res) => {
    try {
        const metric = await prisma.metric.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId }
        });
        if (!metric) return res.status(404).json({ error: 'Metric not found.' });
        res.json(metric);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch metric.' });
    }
});

// POST /api/metrics
router.post('/', [
    body('weightKg').optional().isFloat({ min: 0 }),
    body('sleepHrs').optional().isFloat({ min: 0, max: 24 }),
    body('heartRate').optional().isInt({ min: 0 }),
    body('steps').optional().isInt({ min: 0 }),
    body('recordedAt').optional().isISO8601()
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { weightKg, sleepHrs, heartRate, steps, recordedAt } = req.body;

    try {
        const metric = await prisma.metric.create({
            data: {
                userId: req.user.userId,
                weightKg: weightKg || null,
                sleepHrs: sleepHrs || null,
                heartRate: heartRate || null,
                steps: steps || null,
                recordedAt: recordedAt ? new Date(recordedAt) : new Date()
            }
        });
        res.status(201).json(metric);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create metric.' });
    }
});

// PUT /api/metrics/:id
router.put('/:id', [
    body('weightKg').optional().isFloat({ min: 0 }),
    body('sleepHrs').optional().isFloat({ min: 0, max: 24 }),
    body('heartRate').optional().isInt({ min: 0 }),
    body('steps').optional().isInt({ min: 0 })
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const existing = await prisma.metric.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Metric not found.' });

        const { weightKg, sleepHrs, heartRate, steps } = req.body;

        const updated = await prisma.metric.update({
            where: { id: parseInt(req.params.id) },
            data: {
                ...(weightKg !== undefined && { weightKg }),
                ...(sleepHrs !== undefined && { sleepHrs }),
                ...(heartRate !== undefined && { heartRate }),
                ...(steps !== undefined && { steps })
            }
        });
        res.json(updated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update metric.' });
    }
});

// DELETE /api/metrics/:id
router.delete('/:id', async (req, res) => {
    try {
        const existing = await prisma.metric.findFirst({
            where: { id: parseInt(req.params.id), userId: req.user.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Metric not found.' });

        await prisma.metric.delete({ where: { id: parseInt(req.params.id) } });
        res.json({ message: 'Metric deleted successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete metric.' });
    }
});

module.exports = router;