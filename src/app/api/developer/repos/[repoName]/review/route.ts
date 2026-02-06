import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { sendWhatsApp } from '../../../../../../lib/whatsapp';
import { logSecurityEvent, getIdentity, resolvePerformer } from '../../../../../../lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../../lib/auth';

import db from '../../../../../../lib/db';
import { resolveRepoName } from '../../../../../../lib/repo-utils';


export async function GET(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    console.log(`[API Repo Review] Fetching Meta for ${repoName}. Auth:`, { hasSession: !!session, devEmail: devEmailHeader });

    if (!session?.user && !devEmailHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        console.error('[API Repo Review] GITHUB_TOKEN Missing');
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const octokit = new Octokit({ auth: token });

        // Default metadata
        let author = { name: 'Unknown Author', email: 'unknown@jamps.ltd' };
        let fileCount = 0;

        // 1. Broad Search: Identify the author from JAMPS internal audit logs by looking for ANY activity related to this repo
        try {
            const anyLog = await db.securityLog.findFirst({
                where: {
                    details: {
                        contains: repoName
                    },
                    origin: {
                        notIn: ['System', 'prizefighter69420@gmail.com']
                    },
                    event: {
                        notIn: ['Unauthorized Dev Login Attempt', 'Code Review Sent']
                    }
                },
                orderBy: {
                    createdAt: 'desc'
                }
            });

            if (anyLog && anyLog.origin) {
                const authorEmail = anyLog.origin;
                const dev = await db.developer.findUnique({ where: { email: authorEmail } });
                const user = !dev ? await db.user.findUnique({ where: { email: authorEmail } }) : null;

                author = {
                    name: dev?.name || user?.name || dev?.username || user?.username || 'JAMPS Developer',
                    email: authorEmail
                };
            }
        } catch (err) {
            console.warn(`Could not fetch logs for ${repoName}:`, err);
        }

        // 2. Session Context: If still unknown, use the current executor's identity as a likely candidate
        if (author.email === 'unknown@jamps.ltd' || author.email === 'prizefighter69420@gmail.com') {
            const session = await getServerSession(authOptions);
            if (session?.user?.email && session.user.email !== 'prizefighter69420@gmail.com') {
                author = {
                    name: session.user.name || 'JAMPS Developer',
                    email: session.user.email
                };
            }
        }

        // 3. GitHub Profiling: If still unknown, try GitHub contributors and commit history
        if (author.email === 'unknown@jamps.ltd' || author.email === 'prizefighter69420@gmail.com') {
            try {
                // Try Contributors first
                const { data: contributors } = await octokit.request('GET /repos/{owner}/{repo}/contributors', {
                    owner: org,
                    repo: repoName,
                    per_page: 5
                });

                if (contributors && contributors.length > 0) {
                    for (const contributor of contributors) {
                        if (contributor.login) {
                            const { data: profile } = await octokit.request('GET /users/{username}', {
                                username: contributor.login
                            });

                            if (profile.email && profile.email !== 'prizefighter69420@gmail.com') {
                                author = {
                                    name: profile.name || profile.login || 'GitHub Contributor',
                                    email: profile.email
                                };
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                console.warn(`GitHub contributors lookup failed for ${repoName}`);
            }
        }

        // 4. Last resort fallback: commit history scanning
        if (author.email === 'unknown@jamps.ltd' || author.email === 'prizefighter69420@gmail.com') {
            try {
                const { data: commits } = await octokit.request('GET /repos/{owner}/{repo}/commits', {
                    owner: org,
                    repo: repoName,
                    per_page: 15
                });

                if (commits && commits.length > 0) {
                    for (const commit of commits) {
                        const commitEmail = commit.commit.author?.email;
                        const commitName = commit.commit.author?.name;

                        if (commitEmail &&
                            commitEmail !== 'prizefighter69420@gmail.com' &&
                            !commitEmail.includes('noreply.github.com') &&
                            !commitName?.includes('JAMPS-Ltd')) {

                            const dev = await db.developer.findUnique({ where: { email: commitEmail } });
                            const user = !dev ? await db.user.findUnique({ where: { email: commitEmail } }) : null;

                            author = {
                                name: dev?.name || user?.name || dev?.username || user?.username || commitName || 'Module Author',
                                email: commitEmail
                            };
                            break;
                        }
                    }
                }
            } catch (err) {
                console.warn(`Commit history lookup failed for ${repoName}`);
            }
        }

        try {
            // Get repository details for default branch metadata
            const { data: repoData } = await octokit.request('GET /repos/{owner}/{repo}', {
                owner: org,
                repo: repoName
            });

            const branch = repoData.default_branch || 'main';

            // Get recursive tree to count files
            const { data: treeData } = await octokit.request('GET /repos/{owner}/{repo}/git/trees/{tree_sha}?recursive=1', {
                owner: org,
                repo: repoName,
                tree_sha: branch
            });

            if (treeData && treeData.tree) {
                fileCount = treeData.tree.filter((item: any) => item.type === 'blob').length;
            }
        } catch (treeErr) {
            console.warn(`Could not fetch tree for ${repoName}:`, treeErr);
        }

        return NextResponse.json({
            username: author.name,
            email: author.email,
            fileCount: fileCount
        });
    } catch (error: any) {
        console.error('Error in review metadata API:', error);
        return NextResponse.json({
            error: 'Failed to access repository data',
            details: error.response?.data?.message || error.message
        }, { status: 500 });
    }
}

export async function POST(
    request: Request,
    { params }: { params: Promise<{ repoName: string }> }
) {
    const paramsData = await params;
    const repoName = await resolveRepoName(paramsData.repoName);

    const token = process.env.GITHUB_TOKEN;

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const { authorEmail, authorName, reviewText, markedFiles, reviewerEmail, reviewerName } = body;

        if (!authorEmail || !reviewText) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // 1. Persist to Database First (Critical)
        try {
            if ((db as any).codeReview) {
                await (db as any).codeReview.create({
                    data: {
                        repoName,
                        reviewer: reviewerName || 'JAMPS Reviewer',
                        recipient: authorEmail,
                        reviewText,
                        markedFiles: JSON.stringify(markedFiles)
                    }
                });
            } else {
                const id = Math.random().toString(36).substring(7);
                await db.$executeRawUnsafe(
                    'INSERT INTO "CodeReview" ("id", "repoName", "reviewer", "recipient", "reviewText", "markedFiles", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7)',
                    id, repoName, reviewerName || 'JAMPS Reviewer', authorEmail, reviewText, JSON.stringify(markedFiles), new Date()
                );
            }
        } catch (dbErr: any) {
            console.error('[API Review] DB Save Failed:', dbErr);
            return NextResponse.json({
                error: 'Database Persistence Failed',
                details: dbErr.message
            }, { status: 500 });
        }

        // 2. Log Security Event
        await logSecurityEvent(
            'Code Review Sent',
            reviewerEmail || 'system-reviewer',
            'INFO',
            {
                repo: repoName,
                moduleName: repoName,
                reviewContent: reviewText,
                changes: `Code review submitted for "${repoName}"`,
                recipient: authorEmail,
                filesCount: markedFiles.length,
                reviewerName: reviewerName,
                affectedUser: authorName || authorEmail
            }
        );

        // 3. WhatsApp Dispatch (Priority over Email)
        let whatsappSent = false;
        let whatsappError = null;

        try {
            // Robust fetch via raw SQL to bypass client sync issues
            const results = await db.$queryRawUnsafe(`
                SELECT "phoneNumber" FROM "Developer" WHERE email = $1
                UNION
                SELECT "phoneNumber" FROM "User" WHERE email = $1
                LIMIT 1
            `, authorEmail) as any[];

            if (results[0]?.phoneNumber) {
                const whatsappMsg = `📋 JAMPS CODE REVIEW: Your module "${repoName}" has been reviewed by ${reviewerName || 'the Security Team'}.\n\n💬 SUMMARY: "${reviewText}"\n\n📂 FLAGGED FILES: ${markedFiles.length}\n${markedFiles.slice(0, 3).map((f: string) => `• ${f}`).join('\n')}${markedFiles.length > 3 ? '\n• ...' : ''}\n\nPlease address these comments in your next update.`;
                await sendWhatsApp(results[0].phoneNumber, whatsappMsg);
                whatsappSent = true;
                console.log(`[Review WhatsApp] Dispatched to ${results[0].phoneNumber}`);
            } else {
                whatsappError = 'No registered WhatsApp number found for author.';
            }
        } catch (waErr: any) {
            console.error('[Review WhatsApp] Failed:', waErr);
            whatsappError = waErr.message;
        }

        return NextResponse.json({
            message: whatsappSent
                ? 'Review successfully transmitted to author via WhatsApp.'
                : 'Review saved to ledger, but WhatsApp notification failed.',
            whatsappSent,
            error: whatsappSent ? null : whatsappError
        });
    } catch (error: any) {
        console.error('[API Review] Critical Error:', error);
        return NextResponse.json({
            error: 'Failed to process review',
            details: error.message
        }, { status: 500 });
    }
}
