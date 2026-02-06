require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function check() {
    const prisma = new PrismaClient({
        log: ['query', 'info', 'warn', 'error'],
    });
    try {
        console.log('Attempting to connect to database at:', process.env.DATABASE_URL.split('@')[1]);
        const users = await prisma.user.findMany();
        console.log('Successfully connected!');
        console.log('User count:', users.length);
        if (users.length > 0) {
            console.log('Users list:');
            users.forEach(u => console.log(`- ${u.username} (${u.email})`));
        }
    } catch (error) {
        console.error('--- PRISMA ERROR ---');
        console.error('Name:', error.name);
        console.error('Message:', error.message);
        if (error.code) console.error('Code:', error.code);
        if (error.meta) console.error('Meta:', JSON.stringify(error.meta));
        console.error('Stack:', error.stack);
    } finally {
        await prisma.$disconnect();
    }
}

check();
