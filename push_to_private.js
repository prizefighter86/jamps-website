require('dotenv').config();
const { Octokit } = require('octokit');
const { execSync } = require('child_process');

async function createPrivateRepo() {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';
    const repoName = 'JAMPS-Private-Core'; // Default name

    if (!token) {
        console.error('❌ GITHUB_TOKEN is missing in .env');
        process.exit(1);
    }

    const octokit = new Octokit({ auth: token });

    console.log(`🚀 Creating private repository "${repoName}" in organization "${org}"...`);

    try {
        const response = await octokit.rest.repos.createInOrg({
            org: org,
            name: repoName,
            private: true,
            description: 'Private core repository for JAMPS application'
        });

        const cloneUrl = response.data.clone_url;
        console.log(`✅ Repository created: ${cloneUrl}`);

        // Set up git remote and push
        console.log('📦 Initializing git and pushing files...');

        try {
            // Check if git is initialized
            execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore' });
        } catch (e) {
            execSync('git init');
        }

        // Add remote (remove if exists)
        try {
            execSync('git remote remove private-origin', { stdio: 'ignore' });
        } catch (e) { }

        execSync(`git remote add private-origin ${cloneUrl.replace('https://', `https://${token}@`)}`);

        // Add all files
        execSync('git add .');

        // Commit
        try {
            execSync('git commit -m "Initial private push"');
        } catch (e) {
            console.log('⚠️ Nothing to commit or commit failed (might already be committed)');
        }

        // Push
        console.log('⬆️ Pushing to GitHub...');
        execSync('git push -u private-origin main || git push -u private-origin master');

        console.log('✨ Success! Code pushed to private repository.');

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.response) {
            console.error('Details:', error.response.data);
        }
    }
}

createPrivateRepo();
