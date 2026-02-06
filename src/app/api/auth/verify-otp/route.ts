import { NextResponse } from 'next/server';
import db from '../../../../lib/db';

export async function POST(request: Request) {
    try {
        const { email, token } = await request.json();

        if (!email || !token) {
            return NextResponse.json({ error: 'Email and token required' }, { status: 400 });
        }

        const user = await db.user.findFirst({
            where: {
                email,
                resetToken: token,
                resetTokenExpiry: {
                    gt: new Date()
                }
            }
        });

        if (!user) {
            return NextResponse.json({ error: 'Invalid or expired verification code.' }, { status: 400 });
        }

        return NextResponse.json({ message: 'Code verified successfully' });

    } catch (error) {
        console.error('OTP Verification Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
