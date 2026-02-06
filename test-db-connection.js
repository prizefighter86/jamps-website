require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const userCount = await prisma.user.count();
        console.log('Total users in database:', userCount);

        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                username: true,
                createdAt: true
            }
        });

        users.forEach(u => {
            console.log(`- ID: ${u.id}, Email: ${u.email}, Username: ${u.username}, Created: ${u.createdAt}`);
        });
    } catch (error) {
        console.error('Error connecting to database:', error.message);
        console.error(error.stack);
    } finally {
        await prisma.$disconnect();
    }
}

main();
