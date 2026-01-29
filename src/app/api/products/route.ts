import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';

export async function GET() {
    try {
        const octokit = new Octokit({
            auth: process.env.GITHUB_TOKEN
        });

        const GITHUB_OWNER = 'JAMPS-Ltd';

        let data;
        try {
            // Try fetching from the organization
            const response = await octokit.request(`GET /orgs/${GITHUB_OWNER}/repos`, {
                headers: {
                    'X-GitHub-Api-Version': '2022-11-28'
                },
                sort: 'updated',
                direction: 'desc'
            });
            data = response.data;
        } catch (e) {
            console.log(`Failed to fetch for ${GITHUB_OWNER}, error:`, e);
            // Fallback for user if org fails
            const response = await octokit.request('GET /user/repos', {
                headers: {
                    'X-GitHub-Api-Version': '2022-11-28'
                },
                sort: 'updated',
                direction: 'desc',
                visibility: 'all'
            });
            data = response.data;
        }

        const blacklisted = ['identity-assets', 'jmaps_preview', 'jamps_identity'];
        const products = data
            .filter((repo: any) => !blacklisted.includes(repo.name.toLowerCase()))
            .map((repo: any) => ({
                id: repo.id,
                name: repo.name,
                description: repo.description,
                url: repo.html_url,
                stack: repo.language || 'Unknown'
            }));

        return NextResponse.json(products);
    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error('GitHub Fetch Error:', error.message);
        }

        // Fallback Mock Data still useful if everything fails locally
        return NextResponse.json([
            { id: 101, name: 'JAMPS-Core', description: 'Core system kernel v1.0. High-performance computing module.', url: 'https://github.com/JAMPS-Ltd', stack: 'TypeScript' },
            { id: 102, name: 'Neon-Grid', description: 'Visual mapping interface for cyber-decks.', url: 'https://github.com/JAMPS-Ltd', stack: 'React' },
        ]);
    }
}
