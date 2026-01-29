
const { Octokit } = require('octokit');
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

async function main() {
    const repoName = 'lloolol';
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    console.log(`Checking repo: ${repoName} in org: ${org}`);

    try {
        const { data: commits } = await octokit.request('GET /repos/{owner}/{repo}/commits', {
            owner: org,
            repo: repoName,
            per_page: 5
        });

        console.log('Commits:');
        commits.forEach((c, i) => {
            console.log(`${i}: author email: ${c.commit.author?.email}, name: ${c.commit.author?.name}`);
        });
    } catch (e) {
        console.error('Error fetching commits:', e.message);
    }
}

main();
