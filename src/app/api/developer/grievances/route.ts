import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        const devEmailHeader = request.headers.get('x-developer-email');

        // Allow NextAuth session OR Developer Header
        if (!session && !devEmailHeader) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let grievances: any[] = [];
        const usePrisma = !!(db as any).grievance;

        try {
            if (usePrisma) {
                grievances = await (db as any).grievance.findMany({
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
                throw new Error('Grievance model not found in Prisma client');
            }
        } catch (dbErr: any) {
            // Fallback to raw query if model missing or table exists but Prisma client is out of sync
            if (!usePrisma || dbErr.message?.includes('not found') || dbErr.message?.includes('does not exist')) {
                grievances = await db.$queryRawUnsafe(`
                    SELECT g.*, u.username, u.email, u.name as "userName"
                    FROM "Grievance" g
                    LEFT JOIN "User" u ON g."userId" = u.id
                    ORDER BY g."createdAt" DESC
                `) as any[];

                // Format raw result to match Prisma include structure
                grievances = grievances.map(g => ({
                    ...g,
                    user: {
                        username: g.username,
                        email: g.email,
                        name: g.userName || g.name || 'Unknown'
                    }
                }));
            } else {
                throw dbErr;
            }
        }

        return NextResponse.json(grievances);
    } catch (error) {
        console.error('Forensic Grievance Fetch Error:', error);
        return NextResponse.json({ error: 'Failed to access grievance ledger' }, { status: 500 });
    }
}
