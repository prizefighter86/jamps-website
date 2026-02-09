
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    try {
        const metadata = await prisma.$queryRawUnsafe('SELECT * FROM "StoreMetadata"');
        console.log('StoreMetadata:', metadata);

        const developers = await prisma.developer.findMany();
        console.log('Developers:', developers);

        const users = await prisma.user.findMany();
        console.log('Users:', users);
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
