
const { PrismaClient } = require('c:/Users/asus/OneDrive/Desktop/JAMPS/jamps-app/src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function test() {
    try {
        const result = await prisma.$queryRaw`SELECT 1 as result`;
        console.log('DB Connection OK:', result);
    } catch (e) {
        console.error('DB Connection Failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

test();
