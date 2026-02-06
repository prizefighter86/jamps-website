const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDevelopers() {
    try {
        console.log('Checking Developers...');
        const developers = await prisma.developer.findMany();
        console.log('Developers found:', developers);

        console.log('Checking Users...');
        const users = await prisma.user.findMany();
        console.log('Users found:', users.map(u => ({ username: u.username, email: u.email })));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkDevelopers();
