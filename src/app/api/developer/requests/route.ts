import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';

export async function GET() {
    const session = await getServerSession(authOptions);

    // Basic auth check - in production you'd check for developer role
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const requests = await db.request.findMany({
            include: {
                user: {
                    select: {
                        username: true,
                        email: true,
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return NextResponse.json(requests);
    } catch (error) {
        console.error('Fetch All Requests Error:', error);
        return NextResponse.json({ error: 'Failed to fetch the requisition queue' }, { status: 500 });
    }
}
