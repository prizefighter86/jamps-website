import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';

export async function POST() {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await db.user.update({
            where: { id: (session.user as any).id },
            data: {
                lastHeartbeat: new Date(),
                isOnline: true
            }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Heartbeat Error:', error);
        return NextResponse.json({ error: 'Failed to record heartbeat' }, { status: 500 });
    }
}
