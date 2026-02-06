import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    if (!session && !devEmailHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const logs = await db.securityLog.findMany({
            orderBy: {
                createdAt: 'desc'
            },
            take: 50
        });

        // 1. Extract Unique Emails
        const uniqueEmails = [...new Set(logs
            .map(l => l.origin)
            .filter(o => o && o !== 'System' && o.includes('@'))
            .map(e => e.toLowerCase())
        )];

        let devMap = new Map();
        let userMap = new Map();

        if (uniqueEmails.length > 0) {
            // 2. Batch Fetch Developers (Case Insensitive)
            const developers = await db.developer.findMany({
                where: {
                    email: { in: uniqueEmails, mode: 'insensitive' }
                },
                select: { email: true, username: true, name: true }
            });
            developers.forEach(d => devMap.set(d.email.toLowerCase(), d));

            // 3. Batch Fetch Users
            const users = await db.user.findMany({
                where: {
                    email: { in: uniqueEmails, mode: 'insensitive' }
                },
                select: { email: true, username: true, name: true }
            });
            users.forEach(u => userMap.set(u.email.toLowerCase(), u));
        }

        // 4. Resolve Logs
        const resolvedLogs = logs.map((log) => {
            const originLower = log.origin?.toLowerCase();

            // Check Developer Map First
            if (devMap.has(originLower)) {
                const dev = devMap.get(originLower);
                return { ...log, username: dev.username, developerName: dev.name, type: 'Developer' };
            }

            // Then User Map
            if (userMap.has(originLower)) {
                const user = userMap.get(originLower);
                return { ...log, username: user.username, developerName: user.name, type: 'User' };
            }

            // Fallback: Check 'details' JSON for stored identity (snapshot)
            try {
                if (log.details) {
                    const details = JSON.parse(log.details);
                    if (details.performerUsername) {
                        // Attempt to guess type based on event if implicit
                        const isDevEvent = ['dev login', 'dev logout', 'Repository Addition', 'Repository Deletion', 'Repository Edit', 'Code Review Sent', 'Product Status Update', 'Grievance Resolved'].includes(log.event.toLowerCase()) || ['Repository Addition', 'Repository Deletion', 'Repository Edit', 'Code Review Sent', 'Product Status Update', 'Grievance Resolved'].includes(log.event);
                        const isUserEvent = ['user login', 'user logout', 'Product Download', 'Product Request', 'Grievance Submission'].includes(log.event.toLowerCase()) || ['Product Download', 'Product Request', 'Grievance Submission'].includes(log.event);

                        let type = 'System';
                        if (isDevEvent) type = 'Developer';
                        if (isUserEvent) type = 'User';

                        return { ...log, username: details.performerUsername, developerName: details.performerName, type };
                    }
                }
            } catch (e) { }

            return {
                ...log,
                username: log.origin === 'System' ? 'System' : 'Unknown',
                developerName: null,
                type: log.origin === 'System' ? 'System' : 'User' // Default fallback to User for unknown emails to avoid hiding them too aggressively, or System? prioritizing User ensures they are seen.
            };
        });

        return NextResponse.json(resolvedLogs);
    } catch (error) {
        console.error('Error fetching security logs:', error);
        return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
    }
}
