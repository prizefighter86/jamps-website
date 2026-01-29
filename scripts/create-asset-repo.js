const { Octokit } = require('octokit');
require('dotenv').config();

async function run() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const repoName = 'jamps-identity-vault';
    try {
        await octokit.rest.repos.createInOrg({
            org: process.env.GITHUB_ORG,
            name: repoName,
            description: 'Public asset storage for JAMPS identity profiles.',
            private: false,
            auto_init: true
        });
        console.log('Repo created:', repoName);
    } catch (e) {
        if (e.status === 422) {
            console.log('Repo already exists');
        } else {
            console.error('Error:', e.message);
        }
    }
}

run();
