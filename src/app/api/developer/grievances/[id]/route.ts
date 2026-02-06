import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);
        const devEmailHeader = request.headers.get('x-developer-email');

        if (!session && !devEmailHeader) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const usePrisma = !!(db as any).grievance;

        if (usePrisma) {
            await (db as any).grievance.delete({
                where: { id }
            });
        } else {
            await db.$executeRawUnsafe(
                'DELETE FROM "Grievance" WHERE "id" = $1',
                id
            );
        }

        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Grievance Dismissed',
            performer.email,
            'WARNING',
            {
                grievanceId: id,
                deleterName: performer.username,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username
            }
        );

        return NextResponse.json({ message: 'Grievance dismissed successfully' });
    } catch (error) {
        console.error('Dismissal Error:', error);
        return NextResponse.json({ error: 'Failed to dismiss grievance' }, { status: 500 });
    }
}
