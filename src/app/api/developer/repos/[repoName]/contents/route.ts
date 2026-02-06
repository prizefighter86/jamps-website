import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { resolveRepoName, verifyRepoOwnership } from '@/lib/repo-utils';


export async function GET(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path') || '';

    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    console.log(`[API Repo Contents] Fetching ${repoName}/${path}. Auth:`, { hasSession: !!session, devEmail: devEmailHeader });

    if (!session?.user && !devEmailHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        console.error('[API Repo Contents] GITHUB_TOKEN Missing');
        return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    }

    const octokit = new Octokit({ auth: token });

    try {
        const { data } = await octokit.rest.repos.getContent({
            owner: org,
            repo: repoName,
            path: path
        });

        if (Array.isArray(data)) {
            const items = data.map((item: any) => ({
                name: item.name,
                path: item.path,
                type: item.type,
                sha: item.sha,
                size: item.size
            }));
            return NextResponse.json(items); // Return array directly for consistency with dashboard expectation
        } else {
            return NextResponse.json(data);
        }

    } catch (error: any) {
        console.error(`[API Repo Contents] Error fetching ${repoName}/${path}:`, error.message);
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    const octokit = new Octokit({ auth: token });

    try {
        const { path, content, message, sha } = await request.json();

        if (!path || !content) {
            return NextResponse.json({ error: 'Missing path or content' }, { status: 400 });
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        // Strict Ownership Check
        const isAuthorized = await verifyRepoOwnership(repoName, performer);
        if (!isAuthorized) {
            return NextResponse.json({
                error: 'Security Violation: Access Denied. You do not own this repository.'
            }, { status: 403 });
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
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) return NextResponse.json({ error: 'System Token Missing' }, { status: 500 });
    const octokit = new Octokit({ auth: token });

    try {
        const { path, sha } = await request.json();

        if (!path || !sha) {
            return NextResponse.json({ error: 'Missing path or sha for deletion' }, { status: 400 });
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        // Strict Ownership Check
        const isAuthorized = await verifyRepoOwnership(repoName, performer);
        if (!isAuthorized) {
            return NextResponse.json({
                error: 'Security Violation: Access Denied. You do not own this repository.'
            }, { status: 403 });
        }

        const { data } = await octokit.rest.repos.deleteFile({
            owner: org,
            repo: repoName,
            path: path,
            message: `Delete ${path}`,
            sha: sha
        });

        // Audit Logging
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
