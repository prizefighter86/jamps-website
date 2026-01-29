import { db } from './db';

export async function logSecurityEvent(event: string, origin: string, level: 'INFO' | 'WARNING' | 'CRITICAL' = 'INFO', details?: any) {
    try {
        await db.securityLog.create({
            data: {
                event,
                origin,
                level,
                details: details ? JSON.stringify(details) : null
            }
        });
    } catch (error) {
        console.error('Failed to log security event:', error);
    }
}

export function getIdentity(request: Request, sessionEmail?: string | null) {
    const devEmail = request.headers.get('x-developer-email');
    return devEmail || sessionEmail || 'System';
}

export async function resolvePerformer(request: Request, session?: any) {
    // 1. Explicit Developer Context (via Headers)
    const devEmail = request.headers.get('x-developer-email');

    if (devEmail) {
        const developer = await db.developer.findUnique({
            where: { email: devEmail },
            select: { name: true, email: true, username: true }
        });

        if (developer) {
            return {
                name: developer.name || developer.username,
                email: developer.email,
                username: developer.username,
                role: 'Developer'
            };
        }
    }

    // 2. Standard User Context (via Session Cookie)
    // If we are here, it's either a standard user action OR a dev action missing headers (unlikely if coded right)
    // We treat it as a pure User action to avoid identity overlap.
    const user = session?.user;
    return {
        name: user?.name || 'Unknown',
        email: user?.email || 'System',
        username: (user as any)?.username || user?.email?.split('@')[0] || 'system',
        role: 'User'
    };
}
