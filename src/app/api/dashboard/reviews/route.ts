import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let reviews: any[] = [];
        if ((db as any).codeReview) {
            reviews = await (db as any).codeReview.findMany({
                orderBy: { createdAt: 'desc' }
            });
        } else {
            reviews = await db.$queryRawUnsafe('SELECT * FROM "CodeReview" ORDER BY "createdAt" DESC') as any[];
        }

        // Fetch display names for all repos
        const allMeta = await db.$queryRawUnsafe(`SELECT "repoName", "customName" FROM "StoreMetadata"`) as any[];
        const metaMap = new Map(allMeta.map(m => [m.repoName.toLowerCase(), m.customName]));

        // Forensic identity resolution via SecurityLog & Identity Tables
        const resolvedReviews = await Promise.all(reviews.map(async (review) => {
            const identity = review.reviewer;
            const isEmail = identity.includes('@');

            // Resolve Display Name for the Repo
            const displayRepoName = metaMap.get(review.repoName.toLowerCase()) || review.repoName;

            const baseReview = { ...review, repoName: displayRepoName, originalRepoName: review.repoName };

            // 1. HIGH PRIORITY: Forensic lookup in SecurityLog for "Dev Login" matching this identity/origin
            // This is "Accurate AF" because it finds the specific operative session
            const sessionLog = await db.securityLog.findFirst({
                where: {
                    OR: [
                        { origin: identity },
                        { details: { contains: identity } }
                    ],
                    event: 'Dev Login'
                },
                orderBy: { createdAt: 'desc' }
            });

            if (sessionLog) {
                try {
                    const details = JSON.parse(sessionLog.details || '{}');
                    return {
                        ...baseReview,
                        reviewerName: details.username || identity,
                        reviewerEmail: sessionLog.origin
                    };
                } catch (e) { }
            }

            // 2. Try to resolve via Developer Registry (Username or Email)
            const devByUsername = !isEmail ? await db.developer.findUnique({ where: { username: identity } }) : null;
            const devByEmail = isEmail ? await db.developer.findUnique({ where: { email: identity } }) : null;
            const dev = devByUsername || devByEmail;

            if (dev) {
                return {
                    ...baseReview,
                    reviewerName: dev.username || dev.name || identity,
                    reviewerEmail: dev.email
                };
            }

            // 3. Last Fallback: Standard User registry
            const userByUsername = !isEmail ? await db.user.findFirst({ where: { username: identity } }) : null;
            const userByEmail = isEmail ? await db.user.findUnique({ where: { email: identity } }) : null;
            const user = userByUsername || userByEmail;

            if (user) {
                return {
                    ...baseReview,
                    reviewerName: user.username || user.name || identity,
                    reviewerEmail: user.email
                };
            }

            // 4. Ultimate Fallback
            return {
                ...baseReview,
                reviewerName: isEmail ? identity.split('@')[0] : identity,
                reviewerEmail: isEmail ? identity : 'System'
            };
        }));

        return NextResponse.json(resolvedReviews);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
    }
}
