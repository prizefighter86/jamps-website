const { Octokit } = require('octokit');
require('dotenv').config();

async function run() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    try {
        const res = await octokit.rest.repos.listForOrg({ org: process.env.GITHUB_ORG });
        console.log('Repos:', res.data.map(r => r.name));
    } catch (e) {
        console.error('Error:', e.message);
    }
}

run();
