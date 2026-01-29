const { PrismaClient } = require('./src/lib/generated/prisma-client');

const prisma = new PrismaClient();

async function main() {
    console.log('📦 Starting user records purge...');
    try {
        // Clear dependent records first
        const requests = await prisma.request.deleteMany({});
        console.log(`✅ Deleted ${requests.count} requests.`);

        const users = await prisma.user.deleteMany({});
        console.log(`✅ Deleted ${users.count} users.`);

        console.log('🏁 User wipe complete.');
    } catch (e) {
        console.error('❌ Error during purge:', e.message);
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
