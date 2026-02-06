const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkLogs() {
    try {
        const logs = await prisma.securityLog.findMany({
            where: {
                details: {
                    contains: 'srtjr6iw646ja'
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        console.log('Found logs:', logs.length);
        logs.forEach(log => {
            console.log(`[${log.createdAt.toISOString()}] ${log.event}: ${log.details}`);
        });
    } catch (e) {
        console.error('Error fetching logs:', e);
    } finally {
        await prisma.$disconnect();
    }
}

checkLogs();
