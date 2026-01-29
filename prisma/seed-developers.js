const { PrismaClient } = require('../src/lib/generated/prisma-client');
const prisma = new PrismaClient();

async function main() {
    await prisma.developer.upsert({
        where: { email: 'sarah@jamps.dev' },
        update: {},
        create: {
            email: 'sarah@jamps.dev',
            username: 'sarah_nexus',
            name: 'Sarah',
            role: 'CORE_ENGINEER',
            accessLevel: 10,
            lastActive: new Date()
        }
    });

    await prisma.developer.upsert({
        where: { email: 'admin@jamshub.com' },
        update: {},
        create: {
            email: 'admin@jamshub.com',
            username: 'nexus_prime',
            name: 'System Admin',
            role: 'ADMIN',
            accessLevel: 9,
            lastActive: new Date()
        }
    });

    console.log('Developer records seeded successfully.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
