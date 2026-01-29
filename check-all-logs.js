
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    const allLogs = await prisma.securityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20
    });
    console.log('Last 20 Security Logs:');
    allLogs.forEach(l => {
        console.log(`- Event: ${l.event}, Origin: ${l.origin}, Details: ${l.details}`);
    });
}

main().catch(console.error).finally(() => prisma.$disconnect());
