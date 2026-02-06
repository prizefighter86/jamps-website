import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import * as XLSX from 'xlsx';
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
            orderBy: { createdAt: 'desc' },
            take: 1000 // Limit export to last 1000 for performance
        });

        // --- Identity Resolution Logic (Mirrors /logs route) ---
        const uniqueEmails = [...new Set(logs
            .map(l => l.origin)
            .filter(o => o && o !== 'System' && o.includes('@'))
            .map(e => e.toLowerCase())
        )];

        let devMap = new Map();
        let userMap = new Map();

        if (uniqueEmails.length > 0) {
            const developers = await db.developer.findMany({
                where: { email: { in: uniqueEmails, mode: 'insensitive' } },
                select: { email: true, username: true, name: true }
            });
            developers.forEach(d => devMap.set(d.email.toLowerCase(), d));

            const users = await db.user.findMany({
                where: { email: { in: uniqueEmails, mode: 'insensitive' } },
                select: { email: true, username: true, name: true }
            });
            users.forEach(u => userMap.set(u.email.toLowerCase(), u));
        }

        const resolvedLogs = logs.map((log) => {
            const originLower = log.origin?.toLowerCase();
            let username = 'Unknown';
            let role = 'System';
            let realName = '';

            // 1. Check Maps
            if (devMap.has(originLower)) {
                const dev = devMap.get(originLower);
                username = dev.username;
                role = 'Developer';
                realName = dev.name;
            } else if (userMap.has(originLower)) {
                const user = userMap.get(originLower);
                username = user.username;
                role = 'User';
                realName = user.name;
            }

            // 2. Fallback to Details
            else if (log.details) {
                try {
                    const d = JSON.parse(log.details);
                    if (d.performerUsername) {
                        username = d.performerUsername;
                        realName = d.performerName || '';

                        // Heuristic for Role
                        if (['dev login', 'dev logout', 'code review', 'repository'].some(k => log.event.toLowerCase().includes(k))) role = 'Developer';
                        else if (['user login', 'user logout', 'product download'].some(k => log.event.toLowerCase().includes(k))) role = 'User';
                    }
                } catch (e) { }
            }

            if (log.origin === 'System') {
                role = 'System';
                username = 'System';
            }

            return {
                ...log,
                resolvedUsername: username,
                resolvedRole: role,
                resolvedName: realName
            };
        });

        // --- End Identity Resolution ---

        // Prepare data for Excel
        const data = resolvedLogs.map((log: any) => ({
            'Event ID': log.id,
            'Timestamp': log.createdAt.toISOString(),
            'Local Time': new Date(log.createdAt).toLocaleString(),
            'Event Type': log.event,
            'Role': log.resolvedRole,
            'Username': log.resolvedUsername,
            'Full Name': log.resolvedName,
            'Origin Email': log.origin,
            'Security Level': log.level,
            'Details': log.details || 'No additional data'
        }));

        // Create workbook and worksheet
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Security Logs');

        // Generate buffer
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

        return new NextResponse(excelBuffer, {
            status: 200,
            headers: {
                'Content-Disposition': 'attachment; filename="JAMPS_Security_Audit_Logs.xlsx"',
                'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            },
        });
    } catch (error) {
        console.error('Export Error:', error);
        return NextResponse.json({ error: 'Failed to generate audit export' }, { status: 500 });
    }
}
