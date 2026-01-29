
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany();
    console.log('Total users in database:', users.length);
    users.forEach(u => {
        console.log(`- ${u.email} (${u.username})`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
