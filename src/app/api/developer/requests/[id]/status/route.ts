import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id } = await params;
        const { status } = await request.json();

        // Validate status per requirement: "received", "underdevelopment", "Done"
        const allowedStatuses = ['received', 'underdevelopment', 'done'];
        if (!allowedStatuses.includes(status.toLowerCase())) {
            return NextResponse.json({ error: 'Invalid status transition' }, { status: 400 });
        }

        const updatedRequest = await db.request.update({
            where: { id },
            data: { status: status.toLowerCase() },
            include: { user: true }
        });

        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Product Status Update',
            getIdentity(request, session.user.email),
            'INFO',
            {
                requestId: id,
                newStatus: status,
                product: updatedRequest.productName,
                recipient: updatedRequest.user.email,
                performerName: performer.name,
                performerEmail: performer.email,
                performerUsername: performer.username,
                authorizerName: performer.username
            }
        );

        return NextResponse.json({
            message: 'Status updated. Operative notified via decentralized channels.',
            request: updatedRequest
        });
    } catch (error) {
        console.error('Status Update Error:', error);
        return NextResponse.json({ error: 'Failed to update request status' }, { status: 500 });
    }
}
