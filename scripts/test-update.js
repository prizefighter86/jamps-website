
const { Octokit } = require("octokit");
require('dotenv').config();

async function testUpdate() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const repoName = 'Her';
    const newName = 'Her1';
    const description = 'huhh??';
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    try {
        console.log(`Attempting to update ${repoName} to ${newName} in org ${org}...`);
        const { data } = await octokit.request('PATCH /repos/{owner}/{repo}', {
            owner: org,
            repo: repoName,
            name: newName,
            description: description
        });
        console.log("Success! Updated repo:", data.name);
    } catch (error) {
        console.error("Error updating repo:", error.message);
        if (error.response) {
            console.error("Response data:", error.response.data);
        }
    }
}

testUpdate();
