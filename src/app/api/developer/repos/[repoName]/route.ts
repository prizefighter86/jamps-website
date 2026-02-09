import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { resolveRepoName, verifyRepoOwnership } from '@/lib/repo-utils';
import { sendWhatsApp } from '@/lib/whatsapp';


export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const { name, description, files, deletions, customName, additionalInfo, tags, imageUrl } = await request.json();
        const octokit = new Octokit({ auth: token });
        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        // Strict Ownership Check
        const isAuthorized = await verifyRepoOwnership(repoName, performer);
        if (!isAuthorized) {
            return NextResponse.json({
                error: 'Security Violation: Access Denied. You do not own this repository.'
            }, { status: 403 });
        }

        // Fetch current GitHub details
        const { data: currentRepo } = await octokit.rest.repos.get({
            owner: org,
            repo: repoName
        });

        // Fetch local metadata for comparison and unified logging
        const { db } = await import('@/lib/db');
        let currentLocalMeta: any = null;
        try {
            const metaRes: any[] = await db.$queryRawUnsafe(`
                SELECT "customName", "additionalInfo", "tags", "imageUrl" FROM "StoreMetadata" WHERE LOWER("repoName") = LOWER($1)
            `, repoName);
            if (metaRes.length > 0) currentLocalMeta = metaRes[0];
        } catch (e) { console.error('Failed to fetch local meta for audit:', e); }

        // 1. Metadata Update
        let updatedRepo = currentRepo;
        if (name && name !== repoName) {
            console.log(`[API Repo PATCH] Renaming ${repoName} to ${name}`);
            const { data } = await octokit.rest.repos.update({
                owner: org,
                repo: repoName,
                name: name,
                description: description || currentRepo.description
            });
            updatedRepo = data;

            // SYNC METADATA TABLE on rename
            try {
                await db.$executeRawUnsafe(`
                    UPDATE "StoreMetadata" 
                    SET "repoName" = $1, "customName" = COALESCE("customName", $1) 
                    WHERE LOWER("repoName") = LOWER($2)
                `, name, repoName);
                console.log(`[API Repo PATCH] Successfully synchronized StoreMetadata for rename.`);
            } catch (dbErr) {
                console.error('[API Repo PATCH] Metadata rename sync failed:', dbErr);
            }
        } else if (description !== undefined && description !== currentRepo.description) {
            const { data } = await octokit.rest.repos.update({
                owner: org,
                repo: repoName,
                description: description
            });
            updatedRepo = data;
        }

        // 1b. Update Local Store Metadata (if provided)
        if (customName !== undefined || additionalInfo !== undefined || tags !== undefined || imageUrl !== undefined) {
            try {
                const targetRepo = name || repoName;
                const finalTags = Array.isArray(tags) ? JSON.stringify(tags) : tags;

                await db.$executeRawUnsafe(`
                    UPDATE "StoreMetadata" 
                    SET 
                        "customName" = COALESCE($1, "customName"),
                        "additionalInfo" = COALESCE($2, "additionalInfo"),
                        "tags" = COALESCE($3, "tags"),
                        "imageUrl" = COALESCE($4, "imageUrl")
                    WHERE LOWER("repoName") = LOWER($5)
                `,
                    customName || null,
                    additionalInfo || null,
                    finalTags || null,
                    imageUrl || null,
                    targetRepo
                );
            } catch (e) { console.error('Failed to update local meta:', e); }
        }

        // 2. File Operations (Batch)
        const addedFiles: string[] = [];
        const updatedFiles: string[] = [];
        const removedFiles: string[] = [];

        // Handle Deletions
        if (deletions && Array.isArray(deletions)) {
            const targetRepo = name || repoName;
            for (const del of deletions) {
                try {
                    await octokit.rest.repos.deleteFile({
                        owner: org,
                        repo: targetRepo,
                        path: del.path,
                        message: `Delete ${del.path}`,
                        sha: del.sha
                    });
                    removedFiles.push(del.path);
                } catch (e: any) {
                    console.error(`Failed to delete ${del.path}`, e.message || e);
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
                } catch (e: any) {
                    console.error(`Failed to upload ${file.path}`, e.message || e);
                }
            }
        }

        // 3. Consolidated Audit Log
        const changesSummary = [];
        const hasRename = name && name !== repoName;
        const hasDescChange = description !== undefined && description !== currentRepo.description;
        const hasCustomNameChange = customName !== undefined && customName !== currentLocalMeta?.customName;
        const hasInfoChange = additionalInfo !== undefined && additionalInfo !== currentLocalMeta?.additionalInfo;

        if (hasRename) changesSummary.push(`Renamed GitHub to "${name}"`);
        if (hasDescChange) changesSummary.push(`GitHub Description updated`);
        if (hasCustomNameChange) changesSummary.push(`Display Name set to "${customName}"`);
        if (hasInfoChange) changesSummary.push(`Manifest info updated`);
        if (addedFiles.length > 0) changesSummary.push(`Added ${addedFiles.length} files`);
        if (updatedFiles.length > 0) changesSummary.push(`Updated ${updatedFiles.length} files`);
        if (removedFiles.length > 0) changesSummary.push(`Removed ${removedFiles.length} files`);

        await logSecurityEvent(
            'Repository Edit',
            getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
            'INFO',
            {
                moduleName: repoName,

                // Only include if changed
                oldName: hasRename ? repoName : undefined,
                newName: hasRename ? name : undefined,
                oldDescription: hasDescChange ? currentRepo.description : undefined,
                newDescription: hasDescChange ? description : undefined,
                oldCustomName: hasCustomNameChange ? (currentLocalMeta?.customName || 'None') : undefined,
                newCustomName: hasCustomNameChange ? customName : undefined,
                oldAdditionalInfo: hasInfoChange ? (currentLocalMeta?.additionalInfo || 'None') : undefined,
                newAdditionalInfo: hasInfoChange ? additionalInfo : undefined,

                // Detailed File lists
                fileAdded: addedFiles.length > 0 ? addedFiles.join(', ') : undefined,
                fileUpdated: updatedFiles.length > 0 ? updatedFiles.join(', ') : undefined,
                fileRemoved: removedFiles.length > 0 ? removedFiles.join(', ') : undefined,

                changes: changesSummary.length > 0 ? `Repository "${repoName}" updated: ${changesSummary.join(', ')}.` : `Repository "${repoName}" check-in (no changes detected).`,

                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                editorName: performer.username,
                affectedUser: performer.username
            }
        );

        // 4. WhatsApp Notification (New)
        try {
            // Robust fetch via raw SQL to bypass client sync issues
            const results = await db.$queryRawUnsafe(`
                SELECT "phoneNumber" FROM "Developer" WHERE email = $1
                UNION
                SELECT "phoneNumber" FROM "User" WHERE email = $1
                LIMIT 1
            `, performer.email) as any[];

            if (results[0]?.phoneNumber) {
                const waBody = `🛠️ JAMPS UPDATE: Product "${repoName}" has been successfully updated. Changes: ${changesSummary.join(', ')}.`;
                await sendWhatsApp(results[0].phoneNumber, waBody);
            }
        } catch (waErr) {
            console.error('[Update WhatsApp] Failed:', waErr);
        }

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
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        // Strict Ownership Check
        const isAuthorized = await verifyRepoOwnership(repoName, performer);
        if (!isAuthorized) {
            return NextResponse.json({
                error: 'Security Violation: Access Denied. You do not own this repository.'
            }, { status: 403 });
        }

        const octokit = new Octokit({ auth: token });

        try {
            await octokit.request('DELETE /repos/{owner}/{repo}', {
                owner: org,
                repo: repoName
            });
        } catch (ghError: any) {
            if (ghError.status === 404) {
                console.warn(`[API Repo DELETE] GitHub repo ${org}/${repoName} not found (already deleted?). Proceeding to clean local metadata.`);
            } else {
                throw ghError;
            }
        }

        // 2. Clean up local metadata
        try {
            const { db } = await import('@/lib/db');
            await db.$executeRawUnsafe(`
                DELETE FROM "StoreMetadata" WHERE LOWER("repoName") = LOWER($1)
            `, repoName);
            console.log(`[API Repo DELETE] Metadata for ${repoName} cleared.`);
        } catch (dbErr) {
            console.error('[API Repo DELETE] Metadata cleanup failed:', dbErr);
        }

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
