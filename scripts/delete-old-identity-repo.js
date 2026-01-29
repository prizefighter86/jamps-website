const { Octokit } = require('octokit');
require('dotenv').config();

async function deleteOldRepo() {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';
    const repoName = 'jamps-identity-vault';

    try {
        console.log(`Attempting to delete repository: ${org}/${repoName}...`);

        await octokit.rest.repos.delete({
            owner: org,
            repo: repoName
        });

        console.log(`✅ Successfully deleted repository: ${org}/${repoName}`);
    } catch (error) {
        if (error.status === 404) {
            console.log(`ℹ️  Repository ${org}/${repoName} does not exist or was already deleted.`);
        } else if (error.status === 403) {
            console.error(`❌ Permission denied. Make sure your GitHub token has 'delete_repo' scope.`);
        } else {
            console.error(`❌ Error deleting repository:`, error.message);
        }
    }
}

deleteOldRepo();
