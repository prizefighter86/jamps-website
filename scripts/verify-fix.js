const { Octokit } = require('octokit');
const path = require('path');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const prisma = new PrismaClient();
const token = process.env.GITHUB_TOKEN;
const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';
const alias = 'srtjr6iw646ja';

async function testResolutionAndCheckExistence() {
    console.log(`Step 1: Resolving alias "${alias}"...`);

    const metadata = await prisma.$queryRawUnsafe(`
        SELECT "repoName" FROM "StoreMetadata" 
        WHERE LOWER("customName") = LOWER($1) OR LOWER("repoName") = LOWER($1)
    `, alias);

    if (metadata.length === 0) {
        console.error('No metadata found for alias.');
        await prisma.$disconnect();
        return;
    }

    const realName = metadata[0].repoName;
    console.log(`Resolved to: ${realName}`);

    console.log(`Step 2: Checking existence of "${realName}" on GitHub...`);
    const octokit = new Octokit({ auth: token });

    try {
        const { data } = await octokit.rest.repos.get({
            owner: org,
            repo: realName
        });
        console.log(`Found on GitHub! Full name: ${data.full_name}`);
        console.log('SUCCESS: The logic now correctly identifies the repository.');
    } catch (e) {
        console.error(`FAILED: Could not find "${realName}" on GitHub.`, e.message);
    } finally {
        await prisma.$disconnect();
    }
}

testResolutionAndCheckExistence();
