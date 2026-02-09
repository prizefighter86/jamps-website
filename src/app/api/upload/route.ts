import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { verifyRepoOwnership } from '@/lib/repo-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// Initialize Octokit
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
const GITHUB_OWNER = process.env.GITHUB_ORG || 'JAMPS-Ltd';
const IS_ORG = !!process.env.GITHUB_ORG || GITHUB_OWNER === 'JAMPS-Ltd';

export async function POST(request: Request) {
    try {
        const contentType = request.headers.get('content-type') || '';
        let name, description, files;

        // === UNIFIED HANDLER: Multipart (Form) or JSON ===
        if (contentType.includes('multipart/form-data')) {
            const formData = await request.formData();

            // Check if this is a Repo Upload (has 'name') or Legacy Preview (no 'name')
            const formName = formData.get('name');

            if (formName) {
                // --- REPO UPLOAD (Multipart) ---
                name = formName.toString();
                description = formData.get('description')?.toString() || '';

                const formFiles = formData.getAll('files') as File[];
                files = await Promise.all(formFiles.map(async (file) => ({
                    path: file.name,
                    content: Buffer.from(await file.arrayBuffer()).toString('base64')
                })));

            } else {
                // --- LEGACY AVATAR/PREVIEW UPLOAD ---
                const file = formData.get('file') as File;
                if (!file) {
                    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
                }

                const bytes = await file.arrayBuffer();
                const buffer = Buffer.from(bytes);
                const base64Content = buffer.toString('base64');
                const fileExtension = file.name.split('.').pop() || 'png';
                const fileName = `${crypto.randomUUID()}.${fileExtension}`;
                const filePath = `previews/${fileName}`;
                const REPO_NAME = 'jmaps_preview';

                // Ensure Asset Repo Exists
                try {
                    await octokit.rest.repos.get({ owner: GITHUB_OWNER, repo: REPO_NAME });
                } catch (e: any) {
                    if (e.status === 404) {
                        if (IS_ORG) {
                            await octokit.rest.repos.createInOrg({
                                org: GITHUB_OWNER,
                                name: REPO_NAME,
                                auto_init: true,
                                visibility: 'public'
                            });
                        } else {
                            await octokit.rest.repos.createForAuthenticatedUser({
                                name: REPO_NAME,
                                auto_init: true,
                                visibility: 'public'
                            });
                        }
                    }
                }

                await octokit.rest.repos.createOrUpdateFileContents({
                    owner: GITHUB_OWNER,
                    repo: REPO_NAME,
                    path: filePath,
                    message: `Upload preview: ${fileName}`,
                    content: base64Content,
                    branch: 'main'
                });

                const url = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${REPO_NAME}/main/${filePath}`;
                return NextResponse.json({ url });
            }
        } else {
            // === JSON HANDLER (Legacy/Client fallback) ===
            const body = await request.json();
            name = body.name;
            description = body.description;
            files = body.files;
        }

        console.log(`Processing upload for repository: ${name} in org: ${GITHUB_OWNER}`);

        if (!name || !files || !Array.isArray(files)) {
            return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
        }

        // Sanitize Repo Name
        const originalName = name;
        name = name.replace(/[^a-zA-Z0-9_\-\.]/g, '-');
        if (originalName !== name) {
            console.log(`Sanitized repo name from '${originalName}' to '${name}'`);
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);

        let isNewRepo = false;

        // 1. Ensure Repository Exists
        try {
            await octokit.rest.repos.get({
                owner: GITHUB_OWNER,
                repo: name,
            });

            // Repo exists - Verify Ownership
            const isAuthorized = await verifyRepoOwnership(name, performer);
            if (!isAuthorized) {
                return NextResponse.json({
                    error: 'Security Violation: Access Denied. You do not own this repository.'
                }, { status: 403 });
            }

        } catch (error: any) {
            if (error.status === 404) {
                console.log(`Repository ${name} not found in ${GITHUB_OWNER}. Creating...`);
                isNewRepo = true;
                // Create Repository correctly based on type
                if (IS_ORG) {
                    await octokit.rest.repos.createInOrg({
                        org: GITHUB_OWNER,
                        name: name,
                        description: description || 'Created via JAMPS Hub',
                        auto_init: true,
                        visibility: 'public'
                    });
                } else {
                    await octokit.rest.repos.createForAuthenticatedUser({
                        name: name,
                        description: description || 'Created via JAMPS Hub',
                        auto_init: true,
                        visibility: 'public'
                    });
                }

                // Wait a moment for repo propagation
                await new Promise(resolve => setTimeout(resolve, 3000));

                // === EXPLICIT OWNERSHIP CLAIM ===
                try {
                    // Session and performer already resolved above
                    const userId = (performer as any).email || (performer as any).username || (performer as any).id;

                    if (userId) {
                        const { db } = await import('@/lib/db');
                        await db.$executeRawUnsafe(`
                            INSERT INTO "StoreMetadata" ("repoName", "owner", "customName", "additionalInfo") 
                            VALUES ($1, $2, $3, $4)
                            ON CONFLICT("repoName") DO UPDATE SET 
                                "owner" = EXCLUDED."owner",
                                "customName" = EXCLUDED."customName",
                                "additionalInfo" = EXCLUDED."additionalInfo"
                        `, name, userId, name, description || '');

                        console.log(`[Upload] Automatically claimed ${name} for user ${userId}`);
                    }
                } catch (dbErr) {
                    console.error('[Upload] Failed to set repo ownership:', dbErr);
                }
            } else {
                throw error;
            }
        }

        // 2. Upload Files
        const results = [];
        for (const file of files) {
            console.log(`Uploading ${file.path}...`);

            // Check if file exists to get SHA
            let sha: string | undefined;
            try {
                const { data } = await octokit.rest.repos.getContent({
                    owner: GITHUB_OWNER,
                    repo: name,
                    path: file.path,
                });
                if (data && 'sha' in data) {
                    sha = data.sha;
                }
            } catch (e) {
                // File doesn't exist, proceed
            }

            const response = await octokit.rest.repos.createOrUpdateFileContents({
                owner: GITHUB_OWNER,
                repo: name,
                path: file.path,
                message: description || `Add ${file.path} via JAMPS`,
                content: file.content, // Base64 content
                sha: sha,
            });
            results.push(response.data);
        }

        // 3. Audit Logging
        try {
            // Session and performer already resolved above

            if (isNewRepo) {
                await logSecurityEvent(
                    'Repository Addition',
                    getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
                    'INFO',
                    {
                        repo: name,
                        moduleName: name,
                        changes: `Repository "${name}" created. ${description ? 'Description: ' + description : ''}`,
                        description: description,
                        fileCount: files.length,
                        performerName: performer.name,
                        performerEmail: performer.email,
                        performerUsername: performer.username,
                        creatorName: performer.username,
                        affectedUser: performer.username
                    }
                );
            } else {
                await logSecurityEvent(
                    'Repository Edit',
                    getIdentity(request, performer.email || session?.user?.email || 'dev-console'),
                    'INFO',
                    {
                        moduleName: name,
                        changes: `Repository "${name}" updated with ${files.length} files.`,
                        fileAdded: files.map((f: any) => f.path).join(', '),
                        performerName: performer.name,
                        performerEmail: performer.email,
                        performerUsername: performer.username,
                        editorName: performer.username,
                        affectedUser: performer.username
                    }
                );
            }
        } catch (auditErr) {
            console.error('Audit logging failed in Upload API:', auditErr);
        }

        return NextResponse.json({
            message: 'Upload successful',
            repoUrl: `https://github.com/${GITHUB_OWNER}/${name}`,
            sanitizedName: name,
            results
        });

    } catch (error: any) {
        console.error('Error in /api/upload:', error);
        return NextResponse.json({
            error: error.message || 'Cloud synchronization failed. Check Organization permissions.'
        }, { status: 500 });
    }
}
