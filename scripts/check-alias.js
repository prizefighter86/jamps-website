const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkMetadata() {
    try {
        const metadata = await prisma.$queryRawUnsafe(`
            SELECT * FROM "StoreMetadata" 
            WHERE LOWER("customName") = LOWER($1) 
            OR LOWER("repoName") = LOWER($1)
        `, 'srtjr6iw646ja');

        console.log('Metadata matches:', metadata.length);
        metadata.forEach(m => {
            console.log(JSON.stringify(m, null, 2));
        });
    } catch (e) {
        console.error('Error fetching metadata:', e);
    } finally {
        await prisma.$disconnect();
    }
}

checkMetadata();
