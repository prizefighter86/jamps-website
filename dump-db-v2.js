
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const tables = await prisma.$queryRawUnsafe("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log('--- Tables ---');
        console.table(tables);

        for (const t of tables) {
            if (t.table_name.toLowerCase().includes('metadata')) {
                const data = await prisma.$queryRawUnsafe(`SELECT * FROM \"${t.table_name}\"`);
                console.log(`--- ${t.table_name} ---`);
                console.table(data);
            }
        }
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
