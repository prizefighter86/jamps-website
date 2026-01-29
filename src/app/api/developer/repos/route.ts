import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const octokit = new Octokit({ auth: token });

        // Fetch organization repositories
        const { data: repositories } = await octokit.request('GET /orgs/{org}/repos', {
            org: org,
            sort: 'updated',
            per_page: 50
        });

        // Fetch local metadata to overlay (custom names, descriptions)
        let metaMap: Record<string, any> = {};
        try {
            const { db } = await import('@/lib/db');
            const meta: any[] = await db.$queryRawUnsafe(`SELECT "repoName", "customName", "additionalInfo", "imageUrl" FROM "StoreMetadata"`);
            meta.forEach(m => {
                metaMap[m.repoName] = m;
            });
        } catch (dbErr) {
            console.warn('Failed to fetch local metadata overlays:', dbErr);
        }

        // Filter out system repositories
        const blacklisted = ['jmaps_preview', 'jamps_identity', 'identity-assets'];
        const formattedRepos = repositories
            .filter((repo: any) => !blacklisted.includes(repo.name.toLowerCase()))
            .map((repo: any) => {
                const meta = metaMap[repo.name] || {};
                return {
                    name: meta.customName || repo.name, // Prefer custom name
                    originalName: repo.name,
                    status: repo.archived ? 'Archived' : 'Healthy',
                    branch: repo.default_branch,
                    commits: 0,
                    tech: repo.language || 'Misc',
                    updated_at: repo.updated_at,
                    description: meta.additionalInfo || repo.description, // Prefer local description
                    url: repo.html_url,
                    imageUrl: meta.imageUrl
                };
            });

        return NextResponse.json(formattedRepos);
    } catch (error: any) {
        console.error('Error fetching GitHub repos:', error);
        return NextResponse.json({
            error: 'Failed to fetch repositories',
            details: error.message
        }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const { name, description, isPrivate, files } = await request.json();

        if (!name) {
            return NextResponse.json({ error: 'Repository name is required' }, { status: 400 });
        }

        const octokit = new Octokit({ auth: token });

        // Create the repository
        const { data: newRepo } = await octokit.request('POST /orgs/{org}/repos', {
            org: org,
            name: name,
            description: description || '',
            private: isPrivate || false,
            auto_init: true
        });

        // If files were provided, push them to the repository
        if (files && Array.isArray(files) && files.length > 0) {
            for (const file of files) {
                try {
                    await octokit.request('PUT /repos/{owner}/{repo}/contents/{path}', {
                        owner: org,
                        repo: name,
                        path: file.path,
                        message: `Initial commit: ${file.path}`,
                        content: file.content, // Should be base64
                        branch: newRepo.default_branch || 'main'
                    });
                } catch (fileError) {
                    console.error(`Error uploading file ${file.path}:`, fileError);
                    // Continue with other files even if one fails
                }
            }
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Repository Addition',
            getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
            'INFO',
            {
                repo: name,
                moduleName: name,
                changes: `Repository "${name}" created. ${description ? 'Description: ' + description : ''}`,
                description: description,
                private: isPrivate,
                fileCount: files?.length || 0,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                creatorName: performer.username,
                affectedUser: performer.username
            }
        );

        return NextResponse.json({
            message: 'Repository created successfully',
            repo: newRepo
        });
    } catch (error: any) {
        console.error('Error creating GitHub repo:', error);
        return NextResponse.json({
            error: 'Failed to create repository',
            details: error.response?.data?.message || error.message
        }, { status: 500 });
    }
}
