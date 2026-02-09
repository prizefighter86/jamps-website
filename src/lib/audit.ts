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
    const email = devEmail || sessionEmail || 'System';
    return email === 'System' ? email : email.toLowerCase();
}

export async function resolvePerformer(request: Request, session?: any) {
    // 1. Explicit Developer Context (via Headers)
    const devEmail = request.headers.get('x-developer-email') || session?.user?.email;

    if (devEmail) {
        const developer = await db.developer.findUnique({
            where: { email: devEmail },
            select: { id: true, name: true, email: true, username: true, role: true, accessLevel: true }
        });

        if (developer) {
            return {
                id: developer.id,
                name: developer.name || developer.username,
                email: developer.email,
                username: developer.username,
                role: developer.role,
                accessLevel: developer.accessLevel
            };
        }
    }

    // 2. Standard User Context (via Session Cookie)
    const user = session?.user;
    return {
        id: (user as any)?.id,
        name: user?.name || (user as any)?.username || 'Unknown',
        email: user?.email || 'System',
        username: (user as any)?.username || user?.email?.split('@')[0] || 'system',
        role: 'User'
    };
}
