const { Octokit } = require('octokit');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const token = process.env.GITHUB_TOKEN;
const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

async function listRepos() {
    if (!token) {
        console.error('GITHUB_TOKEN not found');
        return;
    }

    const octokit = new Octokit({ auth: token });

    try {
        console.log(`Listing repos for Org: ${org}`);
        const { data: repos } = await octokit.rest.repos.listForOrg({
            org,
            type: 'all',
            per_page: 100
        });

        console.log(`Found ${repos.length} repos.`);
        repos.forEach(repo => {
            console.log(`- ${repo.name} (${repo.full_name})`);
        });
    } catch (error) {
        console.error('Error listing repos:', error.message);
    }
}

listRepos();
