
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkPhoneNumbers() {
    console.log("--- Checking User Phone Numbers (JSON) ---");
    const users = await prisma.user.findMany({
        select: { email: true, username: true, phoneNumber: true }
    });
    console.log(JSON.stringify(users, null, 2));

    console.log("\n--- Checking Developer Phone Numbers (JSON) ---");
    const devs = await prisma.developer.findMany({
        select: { email: true, username: true, phoneNumber: true }
    });
    console.log(JSON.stringify(devs, null, 2));
}

checkPhoneNumbers()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
