const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- FETCHING ALL RECORDS ---');
    const users = await prisma.user.findMany();
    console.log('Total Users:', users.length);
    users.forEach(u => console.log(`User: ID=${u.id}, Email="${u.email}", Username="${u.username}"`));

    const devs = await prisma.developer.findMany();
    console.log('Total Developers:', devs.length);
    devs.forEach(d => console.log(`Dev: ID=${d.id}, Email="${d.email}", Username="${d.username}"`));
}

main().finally(() => prisma.$disconnect());
