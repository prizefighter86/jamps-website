import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);

        const octokit = new Octokit({
            auth: process.env.GITHUB_TOKEN
        });

        const GITHUB_OWNER = process.env.GITHUB_ORG || 'JAMPS-Ltd';

        let data;
        try {
            // Try fetching from the organization
            const response = await octokit.request(`GET /orgs/${GITHUB_OWNER}/repos`, {
                headers: {
                    'X-GitHub-Api-Version': '2022-11-28',
                    'Cache-Control': 'no-cache'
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
                    'X-GitHub-Api-Version': '2022-11-28',
                    'Cache-Control': 'no-cache'
                },
                sort: 'updated',
                direction: 'desc',
                visibility: 'all'
            });
            data = response.data;
        }

        // Fetch local metadata for merging
        let localMeta: any[] = [];
        try {
            localMeta = await db.$queryRawUnsafe(`SELECT "repoName", "customName", "additionalInfo", "owner" FROM "StoreMetadata"`);
        } catch (dbErr) {
            console.error('Failed to fetch StoreMetadata for products index:', dbErr);
        }

        // Fetch all users and developers for identity resolution (cached for this request)
        const developers = await db.developer.findMany({ select: { username: true, email: true, name: true } });
        const users = await db.user.findMany({ select: { username: true, email: true, name: true, id: true } });

        const resolveAuthor = (owner: string | null) => {
            if (!owner || owner === 'null') return 'JAMPS System';
            const ownerLower = owner.toLowerCase();

            // Check Devs
            const dev = developers.find(d => d.email.toLowerCase() === ownerLower || d.username.toLowerCase() === ownerLower);
            if (dev) return dev.name || dev.username;

            // Check Users
            const user = users.find(u => u.email.toLowerCase() === ownerLower || u.username.toLowerCase() === ownerLower || u.id.toLowerCase() === ownerLower);
            if (user) return user.name || user.username;

            return owner.includes('@') ? owner.split('@')[0] : owner;
        };

        const systemRepos = ['jmaps_preview', 'jamps_identity', 'identity-assets', 'jamps-config'];
        const publicSystemWhitelist = ['jamps-core', 'neon-grid', 'jamps-nexus', 'jamps-global', 'smart-stock-intelligence'];

        const products = data
            .filter((repo: any) => !systemRepos.includes(repo.name.toLowerCase()))
            .map((repo: any) => {
                const repoNameLower = (repo.name || '').toLowerCase();
                const meta = localMeta.find(m =>
                    (m.repoName || '').toLowerCase() === repoNameLower ||
                    (m.customName || '').toLowerCase() === repoNameLower
                );

                return {
                    id: repo.id,
                    name: meta?.customName || repo.name,
                    originalName: repo.name,
                    description: meta?.additionalInfo || repo.description,
                    url: repo.html_url,
                    stack: repo.language || 'Unknown',
                    author: resolveAuthor(meta?.owner || null),
                    owner: meta?.owner || null
                };
            })
            // STRICT PRIVACY FILTER:
            .filter((p: any) => {
                const currentUserEmail = session?.user?.email?.toLowerCase();
                const currentUsername = currentUserEmail?.split('@')[0];
                const targetOwner = p.owner?.toLowerCase();

                // 1. If I own it, I see it.
                if (targetOwner && (targetOwner === currentUserEmail || targetOwner === currentUsername)) return true;

                // 2. If someone else owns it, hide it.
                if (targetOwner && targetOwner !== 'null') return false;

                // 3. If it has NO owner (Unclaimed), only show if it's an official system product.
                return publicSystemWhitelist.includes(p.originalName.toLowerCase());
            });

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
