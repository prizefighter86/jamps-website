const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- USERS ---');
    const users = await prisma.user.findMany();
    users.forEach(u => {
        console.log(`- ${u.email} (${u.username}) IS_ONLINE: ${u.isOnline} LAST_HEARTBEAT: ${u.lastHeartbeat}`);
    });

    console.log('\n--- DEVELOPERS ---');
    const devs = await prisma.developer.findMany();
    devs.forEach(d => {
        console.log(`- ${d.email} (${d.username}) LAST_ACTIVE: ${d.lastActive}`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
