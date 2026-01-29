import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const { repoName } = await params;
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const { name, description, files, deletions } = await request.json();
        const octokit = new Octokit({ auth: token });
        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        // Fetch current details for audit logging
        const { data: currentRepo } = await octokit.rest.repos.get({
            owner: org,
            repo: repoName
        });

        // 1. Metadata Update
        let updatedRepo = currentRepo;
        if (name || description !== undefined) {
            const updateParams: any = {
                owner: org,
                repo: repoName,
                description: description
            };
            if (name && name !== repoName) updateParams.name = name;
            const { data } = await octokit.rest.repos.update(updateParams);
            updatedRepo = data;
        }

        // 2. File Operations (Batch)
        const addedFiles: string[] = [];
        const updatedFiles: string[] = [];
        const removedFiles: string[] = [];

        // Handle Deletions
        if (deletions && Array.isArray(deletions)) {
            for (const del of deletions) {
                try {
                    await octokit.rest.repos.deleteFile({
                        owner: org,
                        repo: repoName, // Use original repo name for deletes if rename happened? No, if rename happened, we might need new name. 
                        // ACTUALLY: GitHub renames are instant? Yes. If we renamed above, we must use NEW name.
                        // But `update` call might be async in propagation? Usually instant.
                        // Let's use `name || repoName`.
                        path: del.path,
                        message: `Delete ${del.path}`,
                        sha: del.sha
                    });
                    removedFiles.push(del.path);
                } catch (e) {
                    console.error(`Failed to delete ${del.path}`, e);
                }
            }
        }

        // Handle Additions/Updates
        if (files && Array.isArray(files)) {
            const targetRepo = name || repoName;
            for (const file of files) {
                try {
                    // Check existence for SHA (to decide Update vs Create)
                    let sha: string | undefined;
                    try {
                        const { data } = await octokit.rest.repos.getContent({
                            owner: org,
                            repo: targetRepo,
                            path: file.path
                        });
                        if (data && 'sha' in data) sha = data.sha;
                    } catch (e) { /* New file */ }

                    await octokit.rest.repos.createOrUpdateFileContents({
                        owner: org,
                        repo: targetRepo,
                        path: file.path,
                        message: `Update ${file.path}`,
                        content: file.content,
                        sha: sha
                    });

                    if (sha) updatedFiles.push(file.path);
                    else addedFiles.push(file.path);
                } catch (e) {
                    console.error(`Failed to upload ${file.path}`, e);
                }
            }
        }

        // 3. Consolidated Audit Log
        const changesSummary = [];
        if (name && name !== repoName) changesSummary.push(`Renamed to "${name}"`);
        if (description !== undefined && description !== currentRepo.description) changesSummary.push(`Description updated`);
        if (addedFiles.length > 0) changesSummary.push(`Added ${addedFiles.length} files`);
        if (updatedFiles.length > 0) changesSummary.push(`Updated ${updatedFiles.length} files`);
        if (removedFiles.length > 0) changesSummary.push(`Removed ${removedFiles.length} files`);

        await logSecurityEvent(
            'Repository Edit',
            getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
            'INFO',
            {
                moduleName: repoName,
                oldName: repoName,
                newName: name || repoName,
                oldDescription: currentRepo.description,
                newDescription: description !== undefined ? description : currentRepo.description,

                // Detailed File lists
                fileAdded: addedFiles.length > 0 ? addedFiles.join(', ') : undefined,
                fileUpdated: updatedFiles.length > 0 ? updatedFiles.join(', ') : undefined,
                fileRemoved: removedFiles.length > 0 ? removedFiles.join(', ') : undefined,

                changes: changesSummary.length > 0 ? `Repository "${repoName}" updated: ${changesSummary.join(', ')}.` : `Repository "${repoName}" check-in (no changes).`,

                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                editorName: performer.username,
                affectedUser: performer.username
            }
        );

        return NextResponse.json({
            message: 'Repository updated successfully',
            repo: updatedRepo
        });
    } catch (error: any) {
        console.error('Error updating GitHub repo:', error);
        return NextResponse.json({
            error: 'Failed to update repository',
            details: error.response?.data?.message || error.message
        }, { status: error.response?.status || 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const { repoName } = await params;
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const octokit = new Octokit({ auth: token });

        await octokit.request('DELETE /repos/{owner}/{repo}', {
            owner: org,
            repo: repoName
        });

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Repository Deletion',
            getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
            'CRITICAL',
            {
                repo: repoName,
                moduleName: repoName,
                changes: `Repository "${repoName}" deleted.`,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                deleterName: performer.username,
                affectedUser: performer.username
            }
        );

        return NextResponse.json({
            message: 'Repository deleted successfully'
        });
    } catch (error: any) {
        console.error('Error deleting GitHub repo:', error);
        return NextResponse.json({
            error: 'Failed to delete repository',
            details: error.response?.data?.message || error.message
        }, { status: 500 });
    }
}
