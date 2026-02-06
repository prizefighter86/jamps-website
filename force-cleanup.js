const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const email = 'santhana1051@gmail.com';
    const username = 'sarahsps';

    console.log(`--- Comprehensive Cleanup for ${email} / ${username} ---`);

    // 1. Check User by email
    const userByEmail = await prisma.user.findUnique({ where: { email } });
    if (userByEmail) {
        console.log('Found User by email:', userByEmail.id);
        await prisma.user.delete({ where: { id: userByEmail.id } });
        console.log('Deleted User by email.');
    }

    // 2. Check User by username
    const userByUsername = await prisma.user.findUnique({ where: { username } });
    if (userByUsername) {
        console.log('Found User by username:', userByUsername.id);
        await prisma.user.delete({ where: { id: userByUsername.id } });
        console.log('Deleted User by username.');
    }

    // 3. Check Developer by email
    const devByEmail = await prisma.developer.findUnique({ where: { email } });
    if (devByEmail) {
        console.log('Found Developer by email:', devByEmail.id);
        await prisma.developer.delete({ where: { id: devByEmail.id } });
        console.log('Deleted Developer by email.');
    }

    // 4. Check Developer by username
    const devByUsername = await prisma.developer.findUnique({ where: { username } });
    if (devByUsername) {
        console.log('Found Developer by username:', devByUsername.id);
        await prisma.developer.delete({ where: { id: devByUsername.id } });
        console.log('Deleted Developer by username.');
    }

    // 5. Check for variants with spaces (the previous issue)
    const allDevs = await prisma.developer.findMany();
    const spaceVariants = allDevs.filter(d =>
        d.username.trim() === username ||
        d.email.trim() === email
    );

    if (spaceVariants.length > 0) {
        console.log(`Found ${spaceVariants.length} space-variant(s) to delete.`);
        for (const v of spaceVariants) {
            await prisma.developer.delete({ where: { id: v.id } });
            console.log(`Deleted space-variant: "${v.username}"`);
        }
    }

    console.log('Cleanup complete.');
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
