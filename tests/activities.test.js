const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/prisma');

let token;

beforeEach(async () => {
    await prisma.weatherLog.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.user.deleteMany();

    const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

    token = res.body.token;
});

afterAll(async () => {
    await prisma.weatherLog.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
});

describe('Activity Routes', () => {
    test('POST /api/activities - should create an activity', async () => {
        const res = await request(app)
            .post('/api/activities')
            .set('Authorization', `Bearer ${token}`)
            .send({ type: 'run', durationMins: 30, distanceKm: 5.0, caloriesBurned: 300 });

        expect(res.statusCode).toBe(201);
        expect(res.body.type).toBe('run');
        expect(res.body.durationMins).toBe(30);
    });

    test('GET /api/activities - should return user activities', async () => {
        await request(app)
            .post('/api/activities')
            .set('Authorization', `Bearer ${token}`)
            .send({ type: 'run', durationMins: 30 });

        const res = await request(app)
            .get('/api/activities')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.length).toBe(1);
    });

    test('PUT /api/activities/:id - should update an activity', async () => {
        const created = await request(app)
            .post('/api/activities')
            .set('Authorization', `Bearer ${token}`)
            .send({ type: 'run', durationMins: 30 });

        const res = await request(app)
            .put(`/api/activities/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ durationMins: 45 });

        expect(res.statusCode).toBe(200);
        expect(res.body.durationMins).toBe(45);
    });

    test('DELETE /api/activities/:id - should delete an activity', async () => {
        const created = await request(app)
            .post('/api/activities')
            .set('Authorization', `Bearer ${token}`)
            .send({ type: 'run', durationMins: 30 });

        const res = await request(app)
            .delete(`/api/activities/${created.body.id}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
    });

    test('GET /api/activities - should reject unauthenticated request', async () => {
        const res = await request(app).get('/api/activities');
        expect(res.statusCode).toBe(401);
    });
});