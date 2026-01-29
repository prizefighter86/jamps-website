
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    const logs = await prisma.securityLog.findMany({
        where: {
            event: 'Repository Created'
        },
        orderBy: { createdAt: 'desc' },
        take: 10
    });
    console.log('Recent Repo Created Logs:');
    logs.forEach(l => {
        console.log(`- Origin: ${l.origin}, Details: ${l.details}`);
    });

    const devs = await prisma.developer.findMany();
    console.log('\nDevelopers:');
    devs.forEach(d => console.log(`- ${d.username} (${d.email})`));
}

main().catch(console.error).finally(() => prisma.$disconnect());
