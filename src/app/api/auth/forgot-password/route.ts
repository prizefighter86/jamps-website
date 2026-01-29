
import { NextResponse } from 'next/server';
import db from '../../../../lib/db';
import { sendEmail } from '../../../../lib/email';
import crypto from 'crypto';

export async function POST(request: Request) {
    try {
        const { email } = await request.json();

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const user = await db.user.findUnique({
            where: { email }
        });

        // Even if user not found, return success to prevent enumeration? 
        // For this internal tool, maybe explicit is better for debugging.
        // Let's return success but check internally.
        if (!user) {
            // Fake success
            return NextResponse.json({ message: 'If an account exists, a reset link has been sent.' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        // Token valid for 1 hour
        const resetTokenExpiry = new Date(Date.now() + 3600000);

        await db.user.update({
            where: { id: user.id },
            data: {
                resetToken,
                resetTokenExpiry
            }
        });

        const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${resetToken}`;

        await sendEmail(
            user.email,
            'JAMPS - Password Recovery',
            `
            <div style="font-family: sans-serif; color: #333;">
                <h1>Access Recovery Protocol</h1>
                <p>Operative ${user.name || user.username},</p>
                <p>A request was received to reset your credentials for the JAMPS Nexus.</p>
                <p>Click the link below to verify your identity and set a new passkey:</p>
                <a href="${resetUrl}" style="display: inline-block; background: #6b21a8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Credentials</a>
                <p>If you did not initiate this request, disregard this transmission.</p>
                <p>Link expires in 1 hour.</p>
            </div>
            `
        );

        return NextResponse.json({ message: 'Reset link sent' });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
