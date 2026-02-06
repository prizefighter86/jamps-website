// Forced re-build comment
import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { sendEmail } from '../../../../../lib/email';
import { sendWhatsApp } from '../../../../../lib/whatsapp';
import db from '../../../../../lib/db';

export async function POST(request: Request) {
    const token = process.env.GITHUB_TOKEN;
    const org = process.env.GITHUB_ORG || 'JAMPS-Ltd';

    if (!token) {
        return NextResponse.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 500 });
    }

    try {
        const { repoName, filePath, reason } = await request.json();

        if (!repoName || !filePath || !reason) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const octokit = new Octokit({ auth: token });

        // 1. Get the last commit for this file to identify the author
        const { data: commits } = await octokit.request('GET /repos/{owner}/{repo}/commits', {
            owner: org,
            repo: repoName,
            path: filePath,
            per_page: 1
        });

        if (!commits || commits.length === 0 || !commits[0].commit.author) {
            return NextResponse.json({ error: 'Could not find author for this file' }, { status: 404 });
        }

        const authorEmail = commits[0].commit.author.email || 'unknown@jamps.ltd';
        const authorName = commits[0].commit.author.name || 'JAMPS User';

        // 2. Send the report email
        const emailSubject = `🚨 SECURITY VIOLATION REPORT: ${repoName}`;
        const emailHtml = `
            <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;">
                <div style="background: #ea580c; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0; font-size: 24px;">Security Violation Notice</h1>
                </div>
                <div style="padding: 30px;">
                    <p>Hello <strong>${authorName}</strong>,</p>
                    <p>This is an automated security notice from the JAMPS Developer Hub.</p>
                    <div style="background: #fff7ed; border-left: 4px solid #ea580c; padding: 15px; margin: 20px 0;">
                        <p style="margin: 0;"><strong>Repository:</strong> ${repoName}</p>
                        <p style="margin: 5px 0;"><strong>Target File:</strong> ${filePath}</p>
                        <p style="margin: 0;"><strong>Reported Reason:</strong> ${reason}</p>
                    </div>
                    <p>A system administrator/developer has flagged your recent contribution as a violation of our safety and compliance protocols.</p>
                    <p style="color: #ef4444; font-weight: bold;">Action Required: Please review the flagged content and rectify the issue immediately to avoid account suspension.</p>
                    <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />
                    <p style="font-size: 12px; color: #666; text-align: center;">JAMPS Distributed Ledger Technology &copy; 2026<br/>Security Operations Center</p>
                </div>
            </div>
        `;

        const emailResult = await sendEmail(authorEmail, emailSubject, emailHtml);

        if (!emailResult.success) {
            throw new Error('Failed to send email notification');
        }

        // 3. Send WhatsApp Alert (New)
        try {
            const recipient = (await db.developer.findUnique({ where: { email: authorEmail } })
                || await db.user.findUnique({ where: { email: authorEmail } })) as any;

            if (recipient?.phoneNumber) {
                const waBody = `🚨 JAMPS SECURITY ALERT: A violation was detected in "${repoName}" at "${filePath}". Reason: ${reason}. Please rectify immediately.`;
                await sendWhatsApp(recipient.phoneNumber, waBody);
            }
        } catch (waErr) {
            console.error('[Violation WhatsApp] Failed:', waErr);
        }

        return NextResponse.json({
            message: 'Violation report submitted and author notified.',
            authorEmail: authorEmail
        });
    } catch (error: any) {
        console.error('Error reporting violation:', error);
        return NextResponse.json({
            error: 'Failed to submit report',
            details: error.response?.data?.message || error.message
        }, { status: 500 });
    }
}
