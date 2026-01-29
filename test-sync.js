const { PrismaClient } = require('./src/lib/generated/prisma-client');
const db = new PrismaClient();

async function testSync() {
    console.log('Testing Profile Synchronization...\n');

    // Check if naveen exists in both tables
    const user = await db.user.findUnique({ where: { username: 'naveen' } });
    const developer = await db.developer.findUnique({ where: { username: 'naveen' } });

    console.log('USER PROFILE:');
    console.log('- Name:', user?.name);
    console.log('- Bio:', user?.bio);
    console.log('- Location:', user?.location);
    console.log('- Website:', user?.website);
    console.log('- GitHub:', user?.githubUrl);
    console.log('- Skills:', user?.skills);
    console.log('- Avatar:', user?.avatarUrl?.substring(0, 50) + '...');

    console.log('\nDEVELOPER PROFILE:');
    console.log('- Name:', developer?.name);
    console.log('- Bio:', developer?.bio);
    console.log('- Location:', developer?.location);
    console.log('- Website:', developer?.website);
    console.log('- GitHub:', developer?.githubUrl);
    console.log('- Skills:', developer?.skills);
    console.log('- Avatar:', developer?.avatarUrl?.substring(0, 50) + '...');

    console.log('\n✅ Sync Status:');
    const synced =
        user?.name === developer?.name &&
        user?.bio === developer?.bio &&
        user?.location === developer?.location &&
        user?.website === developer?.website &&
        user?.githubUrl === developer?.githubUrl &&
        user?.skills === developer?.skills &&
        user?.avatarUrl === developer?.avatarUrl;

    console.log(synced ? '✅ PROFILES ARE SYNCHRONIZED' : '❌ PROFILES ARE NOT SYNCHRONIZED');

    await db.$disconnect();
}

testSync().catch(console.error);
