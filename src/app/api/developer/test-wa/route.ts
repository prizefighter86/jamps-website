import { NextResponse } from 'next/server';
import { sendWhatsApp } from '@/lib/whatsapp';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    if (!session && !devEmailHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { phoneNumber } = await request.json();

        if (!phoneNumber) {
            return NextResponse.json({ error: 'Phone number required' }, { status: 400 });
        }

        console.log(`[Test WA] Triggering test to: ${phoneNumber}`);
        const result = await sendWhatsApp(phoneNumber, '🚀 JAMPS CONNECT: This is a test message to verify your WhatsApp notification link. If you received this, your identity is correctly synchronized.');

        if (result.success) {
            return NextResponse.json({ message: 'Test message dispatched' });
        } else {
            return NextResponse.json({ error: result.error }, { status: 500 });
        }
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
