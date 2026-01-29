
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany({
        where: { isOnline: true }
    });
    const devs = await prisma.developer.findMany({
        where: { lastActive: { gte: new Date(Date.now() - 5 * 60 * 1000) } }
    });

    console.log('Active Users Count:', users.length);
    users.forEach(u => console.log(`- User: ${u.username}`));
    console.log('Active Devs Count:', devs.length);
    devs.forEach(d => console.log(`- Dev: ${d.username}`));
}

main().catch(console.error).finally(() => prisma.$disconnect());
