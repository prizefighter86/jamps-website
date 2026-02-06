const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function main() {
    let output = '--- FETCHING ALL RECORDS ---\n';
    const users = await prisma.user.findMany();
    output += `Total Users: ${users.length}\n`;
    users.forEach(u => output += `User: ID=${u.id}, Email="${u.email}", Username="${u.username}"\n`);

    const devs = await prisma.developer.findMany();
    output += `Total Developers: ${devs.length}\n`;
    devs.forEach(d => output += `Dev: ID=${d.id}, Email="${d.email}", Username="${d.username}"\n`);

    fs.writeFileSync('db-state.txt', output);
    console.log('Saved to db-state.txt');
}

main().finally(() => prisma.$disconnect());
