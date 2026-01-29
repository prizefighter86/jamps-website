
const { PrismaClient } = require('c:/Users/asus/OneDrive/Desktop/JAMPS/jamps-app/src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function test() {
    try {
        const count = await prisma.systemMetric.count();
        console.log('SystemMetric count:', count);
    } catch (e) {
        console.error('SystemMetric check failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

test();
