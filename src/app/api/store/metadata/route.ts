import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { resolveRepoName } from '@/lib/repo-utils';
import { logSecurityEvent, getIdentity, resolvePerformer } from '@/lib/audit';


// TYPES
interface MetaRequest {
    repoName: string;
    action: 'tag' | 'like' | 'wishlist' | 'init' | 'claim';
    data?: any;
}

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const userId = (session.user as any).id || session.user.email;
    const repoName = await resolveRepoName(searchParams.get('repoName') || '');

    try {
        // Init DB if needed
        await ensureTables();

        if (repoName) {
            // Get specific
            const meta = await getRepoMeta(repoName);
            const interaction = await getUserInteraction(userId, repoName);
            return NextResponse.json({ ...meta, ...interaction });
        } else {
            // Get all (for list view optimizations, though we might just fetch per item or bulk)
            const allMeta = await getAllMeta();
            const allInteractions = await getAllUserInteractions(userId);
            return NextResponse.json({ metadata: allMeta, interactions: allInteractions });
        }

    } catch (error) {
        console.error('Metadata Fetch Error:', error);
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = (session.user as any).id || session.user.email;
    const body = await request.json();
    const repoName = await resolveRepoName(body.repoName || '');
    const action = body.action;

    const data = body.data || body; // Support both nested {data: {}} and flat body

    if (!repoName || !action) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    try {
        await ensureTables();

        if (action === 'tag') {
            const tagsSource = data.tags || [];
            const tagsString = typeof tagsSource === 'string' ? tagsSource : JSON.stringify(tagsSource);
            await updateRepoTags(repoName, tagsString, userId, data);

            // Audit Log
            const performer = await resolvePerformer(request, session);
            await logSecurityEvent(
                'Repository Edit',
                getIdentity(request, performer.email || session.user.email),
                'INFO',
                {
                    moduleName: repoName,
                    customName: data.customName,
                    tags: tagsString,
                    changes: `Updated store metadata for "${repoName}": Name set to "${data.customName || repoName}", Tags: ${tagsString}`,
                    performerUsername: performer.username,
                    editorName: performer.username,
                    affectedUser: performer.username
                }
            );
        } else if (action === 'claim') {
            await claimRepo(repoName, userId);

            // Audit Log
            const performer = await resolvePerformer(request, session);
            await logSecurityEvent(
                'Module Claimed',
                getIdentity(request, performer.email || session.user.email),
                'WARNING',
                {
                    moduleName: repoName,
                    changes: `User "${performer.username}" claimed ownership of module "${repoName}".`,
                    performerUsername: performer.username
                }
            );
        } else if (action === 'like') {
            await toggleUserInteraction(userId, repoName, 'isLiked');
            await updateRepoCounts(repoName);
        } else if (action === 'wishlist') {
            await toggleUserInteraction(userId, repoName, 'isWishlisted');
            await updateRepoCounts(repoName);
        }

        // Return updated state
        const meta = await getRepoMeta(repoName);
        const interaction = await getUserInteraction(userId, repoName);
        return NextResponse.json({ ...meta, ...interaction });

    } catch (error: any) {
        console.error('Metadata Update Error:', error);
        return NextResponse.json({
            error: 'Update Failed',
            details: error?.message || String(error)
        }, { status: 500 });
    }
}

// --- DB Helpers (JIT w/ Unsafe Raw for Speed on unknown schema) ---

async function ensureTables() {
    try {
        // Base tables
        await db.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "StoreMetadata" (
                "repoName" TEXT NOT NULL PRIMARY KEY,
                "tags" TEXT DEFAULT '[]',
                "likeCount" INTEGER DEFAULT 0,
                "wishlistCount" INTEGER DEFAULT 0
            );
        `);

        // Migration: Ensure new columns exist (Postgres style)
        const cols = [
            { name: 'imageUrl', type: 'TEXT' },
            { name: 'customName', type: 'TEXT' },
            { name: 'additionalInfo', type: 'TEXT' },
            { name: 'owner', type: 'TEXT' }
        ];

        for (const col of cols) {
            try {
                await db.$executeRawUnsafe(`ALTER TABLE "StoreMetadata" ADD COLUMN "${col.name}" ${col.type};`);
            } catch (e) { /* ignore if column exists */ }
        }

        await db.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "UserStoreInteract" (
                "id" TEXT NOT NULL PRIMARY KEY,
                "userId" TEXT NOT NULL,
                "repoName" TEXT NOT NULL,
                "isLiked" BOOLEAN DEFAULT FALSE,
                "isWishlisted" BOOLEAN DEFAULT FALSE
            );
        `);
    } catch (e) {
        console.error('Table Ensure Error:', e);
    }
}

async function getRepoMeta(repo: string) {
    try {
        // Explicit columns to prevent "cached plan" errors after schema changes
        const res: any[] = await db.$queryRawUnsafe(`
            SELECT "repoName", "tags", "imageUrl", "customName", "additionalInfo", "likeCount", "wishlistCount", "owner"
            FROM "StoreMetadata" 
            WHERE LOWER("repoName") = LOWER($1)
            LIMIT 1
        `, repo);

        if (res.length === 0) return { repoName: repo, tags: [], likeCount: 0, wishlistCount: 0 };

        const r = res[0];
        let parsedTags = [];
        try {
            parsedTags = JSON.parse(r.tags || '[]');
        } catch (e) {
            console.warn(`Failed to parse tags for ${repo}:`, r.tags);
        }

        return {
            ...r,
            tags: parsedTags
        };
    } catch (e) {
        console.error(`getRepoMeta Error for ${repo}:`, e);
        return { repoName: repo, tags: [], likeCount: 0, wishlistCount: 0 };
    }
}

async function getAllMeta() {
    try {
        const res: any[] = await db.$queryRawUnsafe(`
            SELECT "repoName", "tags", "imageUrl", "customName", "additionalInfo", "likeCount", "wishlistCount", "owner"
            FROM "StoreMetadata"
        `);
        return res.map(r => {
            let tags = [];
            try { tags = JSON.parse(r.tags || '[]'); } catch (e) { }
            return { ...r, tags };
        });
    } catch (e) {
        console.error('getAllMeta Error:', e);
        return [];
    }
}

async function getUserInteraction(uid: string, repo: string) {
    try {
        const res: any[] = await db.$queryRawUnsafe(`
            SELECT "userId", "repoName", "isLiked", "isWishlisted" 
            FROM "UserStoreInteract" 
            WHERE "userId" = $1 AND "repoName" = $2
            LIMIT 1
        `, uid, repo);

        if (res.length === 0) return { isLiked: false, isWishlisted: false };
        const r = res[0];
        return {
            isLiked: r.isLiked === true || r.isLiked === 'true' || r.isLiked === 1,
            isWishlisted: r.isWishlisted === true || r.isWishlisted === 'true' || r.isWishlisted === 1
        };
    } catch (e) {
        console.error('getUserInteraction Error:', e);
        return { isLiked: false, isWishlisted: false };
    }
}

async function getAllUserInteractions(uid: string) {
    try {
        const res: any[] = await db.$queryRawUnsafe(`
            SELECT "repoName", "isLiked", "isWishlisted" 
            FROM "UserStoreInteract" 
            WHERE "userId" = $1
        `, uid);
        return res.map(r => ({
            repoName: r.repoName,
            isLiked: r.isLiked === true || r.isLiked === 'true' || r.isLiked === 1,
            isWishlisted: r.isWishlisted === true || r.isWishlisted === 'true' || r.isWishlisted === 1
        }));
    } catch (e) {
        console.error('getAllUserInteractions Error:', e);
        return [];
    }
}

async function updateRepoTags(repo: string, tags: string, userId: string, data: any = {}) {
    const imageUrl = String(data.imageUrl || '');
    const customName = String(data.customName || '');
    const additionalInfo = String(data.additionalInfo || '');

    console.log(`[Store] Syncing Meta for ${repo}:`, { tags, imageUrl, customName, owner: userId });

    // Explicit check for existence and owner
    const existing: any[] = await db.$queryRawUnsafe(`
        SELECT "repoName", "owner" FROM "StoreMetadata" WHERE LOWER("repoName") = LOWER($1)
    `, repo);

    if (existing.length === 0) {
        console.log(`[Store] Creating new meta for ${repo}`);
        await db.$executeRawUnsafe(
            `INSERT INTO "StoreMetadata" ("repoName", "tags", "owner", "imageUrl", "customName", "additionalInfo") VALUES ($1, $2, $3, $4, $5, $6)`,
            repo, tags, userId, imageUrl, customName, additionalInfo
        );
    } else {
        const owner = existing[0].owner;
        const dbRepoName = existing[0].repoName; // Use the exact name stored in DB
        if (!owner || owner === 'null' || owner === '') {
            console.log(`[Store] Claiming ownerless module: ${dbRepoName}`);
            await db.$executeRawUnsafe(
                `UPDATE "StoreMetadata" SET "tags" = $2, "imageUrl" = $3, "customName" = $4, "additionalInfo" = $5, "owner" = $6 WHERE "repoName" = $1`,
                dbRepoName, tags, imageUrl, customName, additionalInfo, userId
            );
        } else {
            console.log(`[Store] Updating existing module: ${dbRepoName}`);
            await db.$executeRawUnsafe(
                `UPDATE "StoreMetadata" SET "tags" = $2, "imageUrl" = $3, "customName" = $4, "additionalInfo" = $5 WHERE "repoName" = $1`,
                dbRepoName, tags, imageUrl, customName, additionalInfo
            );
        }
    }
}

async function claimRepo(repo: string, userId: string) {
    try {
        const existing: any[] = await db.$queryRawUnsafe(`SELECT "repoName", "owner" FROM "StoreMetadata" WHERE "repoName" = $1`, repo);
        if (existing.length === 0) {
            await db.$executeRawUnsafe(`INSERT INTO "StoreMetadata" ("repoName", "owner") VALUES ($1, $2)`, repo, userId);
        } else if (!existing[0].owner || existing[0].owner === 'null' || existing[0].owner === '') {
            await db.$executeRawUnsafe(`UPDATE "StoreMetadata" SET "owner" = $2 WHERE "repoName" = $1`, repo, userId);
        }
    } catch (e) {
        console.error(`claimRepo Error for ${repo}:`, e);
    }
}

async function toggleUserInteraction(uid: string, repo: string, field: 'isLiked' | 'isWishlisted') {
    try {
        const id = `${uid}_${repo}`;
        const res: any[] = await db.$queryRawUnsafe(`
            SELECT "id", "userId", "repoName", "${field}" 
            FROM "UserStoreInteract" 
            WHERE "userId" = $1 AND "repoName" = $2
            LIMIT 1
        `, uid, repo);

        if (res.length === 0) {
            await db.$executeRawUnsafe(
                `INSERT INTO "UserStoreInteract" ("id", "userId", "repoName", "${field}") VALUES ($1, $2, $3, TRUE)`,
                id, uid, repo
            );
        } else {
            const current = res[0][field];
            const isTrue = current === true || current === 1 || current === 'true' || current === 't';
            const newVal = isTrue ? false : true;

            await db.$executeRawUnsafe(
                `UPDATE "UserStoreInteract" SET "${field}" = $1 WHERE "userId" = $2 AND "repoName" = $3`,
                newVal, uid, repo
            );
        }
    } catch (e) {
        console.error(`toggleUserInteraction Error for ${repo}:`, e);
        throw e;
    }
}

async function updateRepoCounts(repo: string) {
    try {
        const likes: any[] = await db.$queryRawUnsafe(`
            SELECT COUNT(*) as c FROM "UserStoreInteract" 
            WHERE "repoName" = $1 AND "isLiked" IS TRUE
        `, repo);

        const wishes: any[] = await db.$queryRawUnsafe(`
            SELECT COUNT(*) as c FROM "UserStoreInteract" 
            WHERE "repoName" = $1 AND "isWishlisted" IS TRUE
        `, repo);

        let likeCount = Number(likes[0]?.c || 0);
        let wishCount = Number(wishes[0]?.c || 0);

        // Upsert metadata count
        const existing: any[] = await db.$queryRawUnsafe(`SELECT "repoName" FROM "StoreMetadata" WHERE "repoName" = $1`, repo);
        if (existing.length === 0) {
            await db.$executeRawUnsafe(`INSERT INTO "StoreMetadata" ("repoName", "likeCount", "wishlistCount") VALUES ($1, $2, $3)`, repo, likeCount, wishCount);
        } else {
            await db.$executeRawUnsafe(`UPDATE "StoreMetadata" SET "likeCount" = $2, "wishlistCount" = $3 WHERE "repoName" = $1`, repo, likeCount, wishCount);
        }
    } catch (e) {
        console.error(`updateRepoCounts Error for ${repo}:`, e);
    }
}
