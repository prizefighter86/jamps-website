require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function tryConnect(url, label) {
    console.log(`\n--- Testing ${label} ---`);
    console.log(`URL: ${url.replace(/:[^:@]+@/, ':****@')}`);
    const prisma = new PrismaClient({
        datasources: { db: { url } },
        log: ['error']
    });
    try {
        const users = await prisma.user.findMany();
        console.log(`SUCCESS! User count: ${users.length}`);
        return true;
    } catch (e) {
        if (e.message.includes('The table `public.User` does not exist')) {
            console.log(`REACHED DATABASE! But table missing.`);
            return true;
        }
        console.log(`FAILED: ${e.message.split('\n')[0]}`);
        return false;
    } finally {
        await prisma.$disconnect();
    }
}

async function run() {
    const base = "postgresql://postgres.shhojdtdatwcnzwdecys:Hachiroku09102010@aws-1-ap-northeast-1.pooler.supabase.com";

    await tryConnect(`${base}:5432/postgres`, "Direct (5432)");
    await tryConnect(`${base}:5432/postgres?sslmode=require`, "Direct (5432) + SSL");
    await tryConnect(`${base}:6543/postgres?pgbouncer=true`, "Pooler (6543)");
    await tryConnect(`${base}:6543/postgres?pgbouncer=true&sslmode=require`, "Pooler (6543) + SSL");
}

run();
