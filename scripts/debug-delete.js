const { Octokit } = require('octokit');
const dotenv = require('dotenv');
const path = require('path');

// Load .env from the root of jamps-app
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const token = process.env.GITHUB_TOKEN;
const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';
// The repo name from the screenshot
const repoName = 'srtjr6iw646ja';

async function testDelete() {
    if (!token) {
        console.error('GITHUB_TOKEN not found in .env');
        return;
    }

    const octokit = new Octokit({ auth: token });

    try {
        console.log(`Checking if repo exists: ${org}/${repoName}`);
        const { data: repo } = await octokit.rest.repos.get({
            owner: org,
            repo: repoName
        });
        console.log(`Found repo: ${repo.full_name}`);

        console.log(`Attempting to delete: ${org}/${repoName}`);
        const response = await octokit.request('DELETE /repos/{owner}/{repo}', {
            owner: org,
            repo: repoName
        });
        console.log('Delete Response:', response.status);
    } catch (error) {
        console.error('Error during deletion:');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Message:', error.message);
        }
    }
}

testDelete();
