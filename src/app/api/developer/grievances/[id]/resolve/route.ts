import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const usePrisma = !!(db as any).grievance;

        if (usePrisma) {
            await (db as any).grievance.update({
                where: { id },
                data: { status: 'resolved' }
            });
        } else {
            await db.$executeRawUnsafe(
                'UPDATE "Grievance" SET "status" = $1 WHERE "id" = $2',
                'resolved',
                id
            );
        }

        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Grievance Resolved',
            getIdentity(request, session.user?.email),
            'INFO',
            {
                grievanceId: id,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                resolverName: performer.username
            }
        );

        return NextResponse.json({ message: 'Grievance resolved successfully' });
    } catch (error) {
        console.error('Resolution Error:', error);
        return NextResponse.json({ error: 'Failed to resolve grievance' }, { status: 500 });
    }
}
