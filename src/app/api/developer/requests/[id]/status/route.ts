import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';
import { sendWhatsApp } from '@/lib/whatsapp';

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    // Allow NextAuth session OR Developer Header
    if (!session && !devEmailHeader) {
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

        let updatedRequest;
        const usePrisma = !!(db as any).request;

        try {
            if (usePrisma) {
                updatedRequest = await (db as any).request.update({
                    where: { id },
                    data: { status: status.toLowerCase() },
                    include: { user: true }
                });
            } else {
                throw new Error('Request model not found in Prisma client');
            }
        } catch (dbErr: any) {
            if (!usePrisma || dbErr.message?.includes('not found') || dbErr.message?.includes('does not exist')) {
                await db.$executeRawUnsafe(
                    'UPDATE "Request" SET "status" = $1 WHERE "id" = $2',
                    status.toLowerCase(),
                    id
                );

                // Fetch the updated request with user info via raw SQL or Prisma
                const rawResults = await db.$queryRawUnsafe(`
                    SELECT r.*, u.username, u.email, u.name as "userName"
                    FROM "Request" r
                    LEFT JOIN "User" u ON r."userId" = u.id
                    WHERE r.id = $1
                `, id) as any[];

                if (rawResults.length === 0) throw new Error('Request not found after update');

                const r = rawResults[0];
                updatedRequest = {
                    ...r,
                    user: {
                        username: r.username,
                        email: r.email,
                        name: r.userName || r.name || 'Unknown'
                    }
                };
            } else {
                throw dbErr;
            }
        }

        const performer = await resolvePerformer(request, session);
        await logSecurityEvent(
            'Product Status Update',
            getIdentity(request, session?.user?.email),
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

        // 3. Notify via WhatsApp
        try {
            // Fetch phone number specifically via raw SQL to bypass sync issues
            const results = await db.$queryRawUnsafe(`
                SELECT u."phoneNumber" 
                FROM "Request" r 
                JOIN "User" u ON r."userId" = u.id 
                WHERE r.id = $1
            `, id) as any[];

            if (results[0]?.phoneNumber) {
                const statusEmoji = status.toLowerCase() === 'done' ? '✅' : '⚙️';
                const waMsg = `${statusEmoji} JAMPS UPDATE: Your request for "${updatedRequest.productName}" status changed to: ${status.toUpperCase()}.`;
                console.log(`[Request Status WA] Sending to: ${results[0].phoneNumber}`);
                await sendWhatsApp(results[0].phoneNumber, waMsg);
            } else {
                console.warn(`[Request Status WA] No phone number found for request ${id}. Results:`, results);
            }
        } catch (waErr) {
            console.error('[Request Status WA] Failed:', waErr);
        }

        return NextResponse.json({
            message: 'Status updated. Operative notified via decentralized channels.',
            request: updatedRequest
        });
    } catch (error) {
        console.error('Status Update Error:', error);
        return NextResponse.json({ error: 'Failed to update request status' }, { status: 500 });
    }
}
