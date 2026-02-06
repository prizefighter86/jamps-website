
const { Octokit } = require('octokit');
require('dotenv').config();

async function testGithub() {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    console.log(`Checking token: ${token ? 'SET' : 'NOT SET'}`);
    console.log(`Org: ${org}`);

    if (!token) return;

    try {
        const octokit = new Octokit({ auth: token });
        const { data: user } = await octokit.rest.users.getAuthenticated();
        console.log(`Authenticated as: ${user.login}`);

        const { data: repos } = await octokit.rest.repos.listForOrg({
            org: org,
            per_page: 5
        });
        console.log(`Found ${repos.length} repos in org ${org}`);
    } catch (e) {
        console.error(`GH Error: ${e.message}`);
    }
}

testGithub();
