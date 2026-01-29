import { NextResponse } from 'next/server';
import { logSecurityEvent } from '@/lib/audit';

export async function POST(request: Request) {
    try {
        const { email, username } = await request.json();

        await logSecurityEvent('Dev Logout', email || 'Unknown', 'INFO', { username });

        return NextResponse.json({ message: 'Developer session terminated successfully' });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to log logout' }, { status: 500 });
    }
}
