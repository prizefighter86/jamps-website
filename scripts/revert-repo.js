
const { Octokit } = require("octokit");
require('dotenv').config();

async function revert() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const repoName = 'Her1';
    const newName = 'Her';
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    try {
        console.log(`Reverting ${repoName} to ${newName} in org ${org}...`);
        await octokit.request('PATCH /repos/{owner}/{repo}', {
            owner: org,
            repo: repoName,
            name: newName
        });
        console.log("Reverted successfully.");
    } catch (error) {
        console.error("Error reverting:", error.message);
    }
}

revert();
