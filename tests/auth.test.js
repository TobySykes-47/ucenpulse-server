const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/prisma');

beforeEach(async () => {
    await prisma.weatherLog.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.weatherLog.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
});

describe('Auth Routes', () => {
    test('POST /api/auth/register - should register a new user', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty('token');
        expect(res.body.user.email).toBe('test@example.com');
    });

    test('POST /api/auth/register - should reject duplicate email', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

        expect(res.statusCode).toBe(409);
    });

    test('POST /api/auth/register - should reject missing fields', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ email: 'test@example.com' });

        expect(res.statusCode).toBe(400);
    });

    test('POST /api/auth/login - should login successfully', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'password123' });

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('token');
    });

    test('POST /api/auth/login - should reject wrong password', async () => {
        await request(app)
            .post('/api/auth/register')
            .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'test@example.com', password: 'wrongpassword' });

        expect(res.statusCode).toBe(401);
    });
});