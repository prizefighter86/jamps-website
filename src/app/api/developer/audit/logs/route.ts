import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
    try {
        const logs = await db.securityLog.findMany({
            orderBy: {
                createdAt: 'desc'
            },
            take: 50
        });

        // Resolve identities (usernames) for the logs
        const resolvedLogs = await Promise.all(logs.map(async (log) => {
            if (!log.origin || log.origin === 'System') return { ...log, username: 'System' };

            // Try to find in Developer first
            const dev = await db.developer.findUnique({
                where: { email: log.origin },
                select: { username: true, name: true }
            });

            if (dev) return { ...log, username: dev.username, developerName: dev.name, type: 'Developer' };

            // Then try User
            const user = await db.user.findUnique({
                where: { email: log.origin },
                select: { username: true, name: true }
            });

            return {
                ...log,
                username: user?.username || 'Unknown',
                developerName: user?.name || null,
                type: user ? 'User' : 'System'
            };
        }));

        return NextResponse.json(resolvedLogs);
    } catch (error) {
        console.error('Error fetching security logs:', error);
        return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
    }
}
