const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const email = 'santhana1051@gmail.com';
    console.log(`Checking for email: ${email}`);

    const user = await prisma.user.findUnique({
        where: { email: email }
    });

    if (user) {
        console.log('Found User:', user);
        // Delete it
        await prisma.user.delete({ where: { id: user.id } });
        console.log('Deleted User with email:', email);
    } else {
        console.log('User not found with email:', email);
    }

    const dev = await prisma.developer.findUnique({
        where: { email: email }
    });

    if (dev) {
        console.log('Found Developer:', dev);
        // Delete it
        await prisma.developer.delete({ where: { id: dev.id } });
        console.log('Deleted Developer with email:', email);
    } else {
        console.log('Developer not found with email:', email);
    }

    // Also check for 'sarahsps' username just in case
    const userByName = await prisma.user.findUnique({ where: { username: 'sarahsps' } });
    if (userByName) console.log('Found User by username sarahsps:', userByName);

    const devByName = await prisma.developer.findUnique({ where: { username: 'sarahsps' } });
    if (devByName) console.log('Found Developer by username sarahsps:', devByName);
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
