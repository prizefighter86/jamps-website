import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import db from '@/lib/db';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    const devEmailHeader = request.headers.get('x-developer-email');

    // Allow NextAuth session OR Developer Header
    if (!session && !devEmailHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        let requests: any[] = [];
        const usePrisma = !!(db as any).request;

        try {
            if (usePrisma) {
                requests = await (db as any).request.findMany({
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
            } else {
                throw new Error('Request model not found in Prisma client');
            }
        } catch (dbErr: any) {
            // Fallback for when Prisma client isn't fully hydrated or table exists but model is missing
            if (!usePrisma || dbErr.message?.includes('not found') || dbErr.message?.includes('does not exist')) {
                requests = await db.$queryRawUnsafe(`
                    SELECT r.*, u.username, u.email, u.name as "userName"
                    FROM "Request" r
                    LEFT JOIN "User" u ON r."userId" = u.id
                    ORDER BY r."createdAt" DESC
                `) as any[];

                // Format raw result to match Prisma include structure
                requests = requests.map(r => ({
                    ...r,
                    user: {
                        username: r.username,
                        email: r.email,
                        name: r.userName || r.name || 'Unknown'
                    }
                }));
            } else {
                throw dbErr;
            }
        }

        return NextResponse.json(requests);
    } catch (error) {
        console.error('Fetch All Requests Error:', error);
        return NextResponse.json({ error: 'Failed to fetch the requisition queue' }, { status: 500 });
    }
}
