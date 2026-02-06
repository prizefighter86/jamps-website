const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkMetadata() {
    try {
        const metadata = await prisma.storeMetadata.findMany({
            where: {
                repoName: {
                    contains: 'srtjr',
                    mode: 'insensitive'
                }
            }
        });
        console.log('Found metadata records:', metadata.length);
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
