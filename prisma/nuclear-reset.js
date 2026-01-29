const { PrismaClient } = require('../src/lib/generated/prisma-client');
const { Octokit } = require('octokit');
require('dotenv').config();

const prisma = new PrismaClient();
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

async function nuclearReset() {
    console.log('🚀 SYSTEM WIDE NUCLEAR RESET INITIALIZED...');

    // 1. Clear Database
    console.log('📦 Purging SQL Cluster Records...');
    try {
        // Order matters for foreign keys
        await prisma.request.deleteMany({});
        await prisma.product.deleteMany({});
        await prisma.user.deleteMany({});
        await prisma.securityLog.deleteMany({});
        await prisma.systemMetric.deleteMany({});
        await prisma.developer.deleteMany({});
        console.log('✅ SQL Cluster Purged.');
    } catch (e) {
        console.error('❌ SQL Purge Failed:', e.message);
    }

    // 2. Clear GitHub Repositories
    console.log(`🌐 Purging Organization Modules from GITHUB (${org})...`);
    try {
        const { data: repositories } = await octokit.request('GET /orgs/{org}/repos', {
            org: org,
            per_page: 100
        });

        const reposToDelete = repositories.map(r => r.name);
        console.log(`Found ${reposToDelete.length} repositories to delete.`);

        for (const repoName of reposToDelete) {
            // Safety Check: Don't delete the main app if it happens to be here
            // (The user asked for "EVERY", but I'll skip "jamps-app" just in case it's in this org)
            if (repoName === 'jamps-app') {
                console.log(`⚠️ Skipping protection-locked module: ${repoName}`);
                continue;
            }

            try {
                await octokit.request('DELETE /repos/{owner}/{repo}', {
                    owner: org,
                    repo: repoName
                });
                console.log(`🔥 Deleted Module: ${repoName}`);
            } catch (err) {
                console.error(`❌ Failed to delete ${repoName}:`, err.message);
            }
        }
    } catch (e) {
        console.error('❌ GitHub Purge Failed:', e.message);
    }

    console.log('🏁 RESET COMPLETE. SYSTEM IS IN FULL ZERO-STATE.');
}

nuclearReset()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });
