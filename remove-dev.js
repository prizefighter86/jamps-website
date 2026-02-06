const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function removeDeveloper() {
    const targetEmail = 'sarah_pssarah_ps@jamps.ltd';
    const targetUsername = 'sarah_pssarah_ps';

    try {
        console.log(`Checking for developer: ${targetUsername} (${targetEmail})...`);

        const developer = await prisma.developer.findFirst({
            where: {
                OR: [
                    { email: targetEmail },
                    { username: targetUsername }
                ]
            }
        });

        if (!developer) {
            console.log('Developer not found.');
            return;
        }

        console.log('Found developer:', developer);
        console.log('Deleting...');

        await prisma.developer.delete({
            where: { id: developer.id }
        });

        console.log('Successfully deleted developer.');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

removeDeveloper();
