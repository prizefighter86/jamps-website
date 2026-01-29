
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function check() {
    try {
        await prisma.$executeRawUnsafe('SELECT 1 FROM "CodeReview" LIMIT 1');
        console.log('TABLE_EXISTS');
    } catch (e) {
        console.log('TABLE_MISSING');
        console.log(e.message);
    } finally {
        await prisma.$disconnect();
    }
}

check();
