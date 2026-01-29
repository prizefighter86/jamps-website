import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { sendEmail } from '../../../../../../lib/email';
import { logSecurityEvent, getIdentity, resolvePerformer } from '../../../../../../lib/audit';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../../lib/auth';

import db from '../../../../../../lib/db';

export async function GET(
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
    const { repoName } = await params;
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

        const emailSubject = `📋 CODE REVIEW SUMMARY: ${repoName}`;
        const emailHtml = `
            <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
                <div style="background: #111827; color: white; padding: 30px; text-align: center;">
                    <h1 style="margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 2px;">Code Review Report</h1>
                    <p style="opacity: 0.7; margin-top: 5px;">Repository: ${repoName}</p>
                </div>
                <div style="padding: 40px;">
                    <p>Hello <strong>${authorName}</strong>,</p>
                    <p>A comprehensive review of your latest contribution to <strong>${repoName}</strong> has been completed by the JAMPS Security & Quality Assurance team.</p>
                    
                    <div style="margin: 30px 0; padding: 25px; background: #f9fafb; border-left: 4px solid #ea580c; border-radius: 4px;">
                        <h3 style="margin: 0 0 10px 0; color: #111827;">Reviewer Comments:</h3>
                        <p style="margin: 0; line-height: 1.6; color: #4b5563; font-style: italic;">"${reviewText}"</p>
                    </div>

                    <h3 style="font-size: 14px; text-transform: uppercase; letter-spacing: 1px; color: #9ca3af; margin-bottom: 15px;">Flagged Files (${markedFiles.length})</h3>
                    <ul style="padding: 0; margin: 0; list-style: none;">
                        ${markedFiles.map((file: string) => `
                            <li style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; color: #374151; font-family: monospace; font-size: 13px;">
                                <span style="color: #ea580c; margin-right: 10px;">•</span> ${file}
                            </li>
                        `).join('')}
                    </ul>

                    <p style="margin-top: 30px; font-size: 14px; color: #6b7280;">Please address these comments in your next pull request. Failure to comply with safety protocols may result in restricted deployment access.</p>
                    
                    <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 30px 0;" />
                    <p style="font-size: 11px; color: #9ca3af; text-align: center;">
                        JAMPS Distributed Ledger Technology &copy; 2026<br/>
                        Automated Review System • Internal Use Only
                    </p>
                </div>
            </div>
        `;

        const emailResult = await sendEmail(authorEmail, emailSubject, emailHtml);

        if (!emailResult.success) {
            throw new Error('Email delivery failed');
        }

        const session = await getServerSession(authOptions);
        const performer = await resolvePerformer(request, session);
        const activeReviewerEmail = performer.email;
        const activeReviewerName = performer.name;

        try {
            if ((db as any).codeReview) {
                await (db as any).codeReview.create({
                    data: {
                        repoName,
                        reviewer: activeReviewerName,
                        recipient: authorEmail,
                        reviewText,
                        markedFiles: JSON.stringify(markedFiles)
                    }
                });
            } else {
                // Fallback to raw query if model is missing in client (e.g. during generation lock)
                await db.$executeRawUnsafe(
                    'INSERT INTO "CodeReview" ("id", "repoName", "reviewer", "recipient", "reviewText", "markedFiles", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7)',
                    Math.random().toString(36).substring(7),
                    repoName,
                    activeReviewerName,
                    authorEmail,
                    reviewText,
                    JSON.stringify(markedFiles),
                    new Date()
                );
            }
        } catch (dbErr) {
            console.error('Database persistence for review failed, but email was sent:', dbErr);
        }

        await logSecurityEvent(
            'Code Review Sent',
            activeReviewerEmail,
            'INFO',
            {
                repo: repoName,
                moduleName: repoName, // For detailed view
                reviewContent: reviewText, // For detailed view
                changes: `Code review sent for "${repoName}": ${reviewText}`,
                recipient: authorEmail,
                filesCount: markedFiles.length,
                reviewerName: performer.username,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                affectedUser: authorName || authorEmail // For "Author" display
            }
        );

        return NextResponse.json({ message: 'Review successfully transmitted to author.' });
    } catch (error: any) {
        console.error('Error sending review:', error);
        return NextResponse.json({
            error: 'Failed to send review',
            details: error.message
        }, { status: 500 });
    }
}
