
const { Octokit } = require("octokit");
require('dotenv').config();

async function test() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    try {
        const { data } = await octokit.request('GET /orgs/{org}/repos', {
            org: process.env.GITHUB_ORG || 'JAMPS-Ltd'
        });
        console.log("Repos found:", data.map(r => r.name));
    } catch (error) {
        console.error("Error fetching repos:", error.message);
        if (error.response) {
            console.error("Response data:", error.response.data);
        }
    }
}

test();
