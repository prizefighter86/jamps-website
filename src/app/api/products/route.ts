import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';

export async function GET() {
    try {
        const octokit = new Octokit({
            auth: process.env.GITHUB_TOKEN
        });

        const { data } = await octokit.request('GET /orgs/JAMPS-Ltd/repos', {
            org: 'JAMPS-Ltd',
            headers: {
                'X-GitHub-Api-Version': '2022-11-28'
            }
        });

        const products = data.map((repo: { id: number; name: string; description: string; html_url: string; language: string }) => ({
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

        // Fallback Mock Data for demo purposes if API fails (e.g. no token or empty org)
        return NextResponse.json([
            { id: 101, name: 'JAMPS-Core', description: 'Core system kernel v1.0. High-performance computing module.', url: 'https://github.com/JAMPS-Ltd', stack: 'TypeScript' },
            { id: 102, name: 'Neon-Grid', description: 'Visual mapping interface for cyber-decks.', url: 'https://github.com/JAMPS-Ltd', stack: 'React' },
            { id: 103, name: 'Protocol-Zero', description: 'Encrypted communication layer.', url: 'https://github.com/JAMPS-Ltd', stack: 'Go' },
            { id: 104, name: 'Data-Siphon', description: 'Automated data extraction tool.', url: 'https://github.com/JAMPS-Ltd', stack: 'Python' },
        ]);
    }
}
