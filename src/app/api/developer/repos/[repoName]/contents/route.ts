import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const { repoName } = await params;
    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path') || '';

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    const octokit = new Octokit({ auth: token });

    try {
        const { data } = await octokit.rest.repos.getContent({
            owner: org,
            repo: repoName,
            path: path
        });

        // If it's a directory, return array. If file, return details.
        // GitHub API returns array for dir, object for file.
        // We only really want to list specific files or top level for now.
        // The user wants "files in the repository", likely a flat or simple nested list.
        // For editing, we might want the content if path is specific.

        if (Array.isArray(data)) {
            // It's a directory listing
            const items = data.map((item: any) => ({
                name: item.name,
                path: item.path,
                type: item.type, // 'file' or 'dir'
                sha: item.sha,
                size: item.size
            }));
            return NextResponse.json({ items });
        } else {
            // It's a specific file content request
            return NextResponse.json({
                name: (data as any).name,
                path: (data as any).path,
                sha: (data as any).sha,
                type: (data as any).type,
                content: (data as any).content, // base64
                encoding: (data as any).encoding
            });
        }

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const { repoName } = await params;
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    const octokit = new Octokit({ auth: token });

    try {
        const { path, content, message, sha } = await request.json();

        if (!path || !content) {
            return NextResponse.json({ error: 'Missing path or content' }, { status: 400 });
        }

        const { data } = await octokit.rest.repos.createOrUpdateFileContents({
            owner: org,
            repo: repoName,
            path: path,
            message: message || `Update ${path}`,
            content: content,
            sha: sha || undefined // SHA required for updates, omitted for new files
        });

        // Audit Logging
        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Repository Edit',
            getIdentity(request, session?.user?.email),
            'INFO',
            {
                moduleName: repoName,
                fileAdded: !sha ? path : undefined,
                fileUpdated: sha ? path : undefined,
                path: path,
                changes: sha ? `File "${path}" updated.` : `File "${path}" added to repository.`,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                editorName: performer.username
            }
        );

        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const { repoName } = await params;
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    const octokit = new Octokit({ auth: token });

    try {
        const { path, sha } = await request.json();

        if (!path || !sha) {
            return NextResponse.json({ error: 'Missing path or sha for deletion' }, { status: 400 });
        }

        const { data } = await octokit.rest.repos.deleteFile({
            owner: org,
            repo: repoName,
            path: path,
            message: `Delete ${path}`,
            sha: sha
        });

        // Audit Logging
        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Repository Edit', // Deleting a file is an edit to the repo
            getIdentity(request, session?.user?.email),
            'WARNING',
            {
                moduleName: repoName,
                fileRemoved: path,
                path: path,
                changes: `File "${path}" removed from repository.`,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                editorName: performer.username
            }
        );

        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}
