import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        let body;
        try {
            body = await request.json();
        } catch (e) {
            return NextResponse.json({ success: true, message: 'No payload' });
        }
        const { username, email, leaving } = body;
        const timestamp = leaving ? new Date(Date.now() - 10 * 60 * 1000) : new Date();

        // Update Developer lastActive
        if (email) {
            await db.developer.updateMany({
                where: { email: email },
                data: { lastActive: timestamp }
            });
        } else if (username) {
            await db.developer.updateMany({
                where: { username: username },
                data: { lastActive: timestamp }
            });
        }

        // Also update regular user heartbeat if session exists
        const session = await getServerSession(authOptions);
        if (session?.user?.email) {
            await db.user.updateMany({
                where: { email: session.user.email },
                data: {
                    lastHeartbeat: timestamp,
                    isOnline: !leaving
                }
            });
        }

        return NextResponse.json({ success: true, timestamp });
    } catch (error) {
        console.error('Dev Heartbeat Error:', error);
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
}
