
import { NextResponse } from 'next/server';
import db from '../../../../lib/db';
import { sendWhatsApp } from '../../../../lib/whatsapp';

export async function POST(request: Request) {
    try {
        const { email } = await request.json();

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const user = await db.user.findUnique({
            where: { email }
        });

        if (!user) {
            // To prevent email enumeration, but in this specific request context 
            // we need to know if we can send WhatsApp.
            // However, typical security practice is generic message.
            // Let's be helpful for this project.
            return NextResponse.json({ error: 'No account found with this email.' }, { status: 404 });
        }

        if (!user.phoneNumber) {
            return NextResponse.json({
                error: 'No WhatsApp number associated with this account. Please contact administration.'
            }, { status: 400 });
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        console.log(`[Forgot Password] Generated OTP for ${email}: ${otp}`);

        // Token valid for 15 minutes
        const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);

        await db.user.update({
            where: { id: user.id },
            data: {
                resetToken: otp,
                resetTokenExpiry
            }
        });

        const whatsappBody = `*JAMPS SECURITY PROTOCOL*\n\nYour account recovery code is: *${otp}*\n\nThis code expires in 15 minutes. Do not share this with anyone.`;

        console.log(`[Forgot Password] Sending WhatsApp to ${user.phoneNumber}`);
        const waResult = await sendWhatsApp(user.phoneNumber, whatsappBody);

        if (!waResult.success) {
            return NextResponse.json({ error: 'Failed to send WhatsApp message. ' + waResult.error }, { status: 500 });
        }

        return NextResponse.json({ message: 'Verification code sent to your WhatsApp.' });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
