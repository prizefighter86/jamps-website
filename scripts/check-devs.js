
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDevelopers() {
    try {
        const developers = await prisma.developer.findMany();
        console.log('Developers:', developers.map(d => `${d.username} (${d.name})`));
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

checkDevelopers();
