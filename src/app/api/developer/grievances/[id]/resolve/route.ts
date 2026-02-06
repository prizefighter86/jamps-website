import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { sendWhatsApp } from '@/lib/whatsapp';

export async function POST(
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
            await (db as any).grievance.update({
                where: { id },
                data: { status: 'resolved' }
            });
        } else {
            // Fallback for raw query
            await db.$executeRawUnsafe(
                'UPDATE "Grievance" SET "status" = $1 WHERE "id" = $2',
                'resolved',
                id
            );
        }

        // Send WhatsApp Notification (Robust Fetch)
        try {
            const results = await db.$queryRawUnsafe(`
                SELECT u."phoneNumber", g.subject 
                FROM "Grievance" g 
                JOIN "User" u ON g."userId" = u.id 
                WHERE g.id = $1
            `, id) as any[];

            if (results[0]?.phoneNumber) {
                const msg = `✅ JAMPS CARE: Your grievance "${results[0].subject}" has been RESOLVED by our engineering team. Thank you for your patience.`;
                await sendWhatsApp(results[0].phoneNumber, msg);
            }
        } catch (waErr) {
            console.error('[Grievance Resolution WA] Failed:', waErr);
        }

        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Grievance Resolved',
            getIdentity(request, session?.user?.email),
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
