
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const meta = await prisma.$queryRawUnsafe('SELECT * FROM "StoreMetadata"');
        console.log('--- StoreMetadata Content ---');
        console.table(meta);

        // Check if there are any users to see what IDs look like
        const users = await prisma.$queryRawUnsafe('SELECT id, email, username FROM "User"');
        console.log('\n--- Users Content ---');
        console.table(users);
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
