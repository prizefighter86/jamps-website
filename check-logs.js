const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkLogs() {
    const logs = await prisma.securityLog.findMany({
        where: { event: { in: ['Repository Edit', 'Metadata Update'] } },
        orderBy: { createdAt: 'desc' },
        take: 10
    });

    console.log('Recent Repository Edit Logs:');
    logs.forEach(log => {
        console.log(`- [${log.createdAt.toISOString()}] ${log.event}: ${log.changes}`);
        try {
            const details = JSON.parse(log.details);
            console.log(`  Details: ${JSON.stringify(details, null, 2)}`);
        } catch (e) {
            console.log(`  Details (Raw): ${log.details}`);
        }
        console.log('---');
    });
}

checkLogs().finally(() => prisma.$disconnect());
