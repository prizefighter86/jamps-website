const { Octokit } = require('octokit');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });


const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

async function checkUser() {
    try {
        const { data: user } = await octokit.rest.users.getAuthenticated();
        console.log(`Authenticated as: ${user.login}`);

        const { data: orgs } = await octokit.rest.orgs.listForAuthenticatedUser();
        console.log('Member of orgs:');
        orgs.forEach(o => console.log(`- ${o.login}`));
    } catch (e) {
        console.error('Error:', e.message);
    }
}

checkUser();
