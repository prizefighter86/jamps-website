import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';
import { logSecurityEvent } from '@/lib/audit';

export async function POST() {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Immediately set user as offline when terminal/tab is closed
        await db.user.update({
            where: { id: (session.user as any).id },
            data: {
                isOnline: false
            }
        });

        await logSecurityEvent('User Logout (Tab Closure)', session.user.email || 'Unknown', 'INFO');

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Closure Reset Error:', error);
        return NextResponse.json({ error: 'Failed to signal closure' }, { status: 500 });
    }
}
