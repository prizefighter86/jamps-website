
const { PrismaClient } = require('./src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    const logs = await prisma.securityLog.findMany({
        where: {
            details: {
                contains: 'lloolol'
            }
        }
    });
    console.log('Logs containing "lloolol":', JSON.stringify(logs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
