
import { PrismaClient } from './src/lib/generated/prisma-client';
const prisma = new PrismaClient();

async function main() {
    const devs = await prisma.developer.findMany();
    console.log('Developers:', devs);
    const users = await prisma.user.findMany();
    console.log('Users:', users);
    const logs = await prisma.securityLog.findMany({
        where: { event: 'Repository Created' }
    });
    console.log('Repo Created Logs:', logs);
}

main();
