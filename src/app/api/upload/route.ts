import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Octokit } from 'octokit';

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { name, description, files } = await request.json();

        if (!name || !/^[a-zA-Z0-9-]+$/.test(name)) {
            return NextResponse.json({ error: 'Invalid repository name. Use alphanumeric and hyphens only.' }, { status: 400 });
        }

        if (!process.env.GITHUB_TOKEN) {
            return NextResponse.json({
                error: 'Configuration Error: GITHUB_TOKEN is missing in .env file.'
            }, { status: 500 });
        }

        const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
        const orgName = 'JAMPS-Ltd'; // Ensure this matches your target setup (Org vs User)

        // 1. Create or Get Repository
        try {
            await octokit.request('POST /orgs/{org}/repos', {
                org: orgName,
                name: name,
                description: description,
                homepage: 'https://jamps.ltd',
                private: false,
                auto_init: true
            });
        } catch (error: any) {
            // If repo exists (422), continue. Otherwise rethrow.
            if (error.status !== 422) {
                // Should also check if it's a 404 on the Org, maybe fallback to user?
                // For now, let's assume Org is correct or throw specific error.
                console.error("Repo creation failed:", error.response?.data?.message);
                throw error;
            }
            // Repo exists, we proceed to add files to it.
        }

        // 2. Upload Selected Files (if any)
        if (files && Array.isArray(files) && files.length > 0) {
            let latestCommitSha;
            try {
                // Get HEAD of main branch
                const { data: refData } = await octokit.request('GET /repos/{owner}/{repo}/git/ref/{ref}', {
                    owner: orgName,
                    repo: name,
                    ref: 'heads/main',
                });
                latestCommitSha = refData.object.sha;
            } catch (e) {
                // If main branch doesn't exist, we might need to handle it.
                throw new Error("Could not find main branch. Is the repository initialized?");
            }

            const { data: commitData } = await octokit.request('GET /repos/{owner}/{repo}/git/commits/{commit_sha}', {
                owner: orgName,
                repo: name,
                commit_sha: latestCommitSha,
            });
            const baseTreeSha = commitData.tree.sha;

            // Create Blobs
            const treeItems = await Promise.all(files.map(async (file: any) => {
                const { data: blob } = await octokit.request('POST /repos/{owner}/{repo}/git/blobs', {
                    owner: orgName,
                    repo: name,
                    content: file.content,
                    encoding: 'base64',
                });
                return {
                    path: file.path,
                    mode: '100644',
                    type: 'blob',
                    sha: blob.sha,
                } as const;
            }));

            // Create Tree
            const { data: newTree } = await octokit.request('POST /repos/{owner}/{repo}/git/trees', {
                owner: orgName,
                repo: name,
                base_tree: baseTreeSha,
                tree: treeItems,
            });

            // Create Commit
            const { data: newCommit } = await octokit.request('POST /repos/{owner}/{repo}/git/commits', {
                owner: orgName,
                repo: name,
                message: 'feat: Upload files via JAMPS Dashboard',
                tree: newTree.sha,
                parents: [latestCommitSha],
            });

            // Update Head
            await octokit.request('PATCH /repos/{owner}/{repo}/git/refs/{ref}', {
                owner: orgName,
                repo: name,
                ref: 'heads/main',
                sha: newCommit.sha,
            });
        }

        return NextResponse.json({ message: 'Files processed successfully' });
    } catch (error: unknown) {
        console.error('GitHub API Error:', error);

        const err = error as { response?: { data?: { message?: string } }; message?: string };
        const msg = err.response?.data?.message || err.message || 'Failed to process repository request';

        return NextResponse.json({ error: `GitHub Error: ${msg}` }, { status: 500 });
    }
}
