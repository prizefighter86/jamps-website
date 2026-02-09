import { db } from './db';

/**
 * Resolves a potentially aliased repository name to its original GitHub name.
 * @param name The name to resolve (could be customName or original repoName)
 * @returns The original GitHub repoName
 */
export async function resolveRepoName(name: string): Promise<string> {
    if (!name) return name;

    // Trim input name
    const searchName = name.trim();

    try {
        // Try multiple matching strategies for robustness against whitespace/formatting issues
        // Prioritize customName matches over repoName matches to avoid collisions with ghost records
        const metadata: any = await db.$queryRawUnsafe(`
            SELECT "repoName" FROM "StoreMetadata" 
            WHERE 
                LOWER(TRIM("customName")) = LOWER($1) OR 
                LOWER(TRIM("repoName")) = LOWER($1)
            ORDER BY (LOWER(TRIM("customName")) = LOWER($1)) DESC
            LIMIT 1
        `, searchName);

        if (metadata.length > 0) {
            const resolved = metadata[0].repoName.trim();
            console.log(`[resolveRepoName] Resolved "${name}" to "${resolved}"`);
            return resolved;
        }
    } catch (e) {
        console.warn(`[resolveRepoName] Failed to resolve alias for "${name}":`, e);
    }

    return name;
}

/**
 * Verifies if the performer is the owner of the repository.
 * Returns true if the repo has no owner (system/unclaimed) or if the performer matches the owner.
 * Returns false if the repo is owned by someone else.
 */
export async function verifyRepoOwnership(repoName: string, performer: any): Promise<boolean> {
    // 0. ADMIN Override
    if (performer?.role === 'ADMIN' || (performer?.accessLevel && performer.accessLevel >= 9)) {
        return true;
    }

    try {
        const result: any[] = await db.$queryRawUnsafe(`
            SELECT "owner" FROM "StoreMetadata" WHERE LOWER("repoName") = LOWER($1)
        `, repoName);

        if (result.length === 0) return true;

        const owner = result[0].owner;
        if (!owner || owner === 'null') return true; // System or Unclaimed

        const ownerId = String(owner).toLowerCase();
        const pId = String(performer.id || '').toLowerCase();
        const pEmail = String(performer.email || '').toLowerCase();
        const pUser = String(performer.username || '').toLowerCase();

        return (ownerId === pId || ownerId === pEmail || ownerId === pUser);
    } catch (e) {
        console.error('[verifyRepoOwnership] Check failed:', e);
        return false; // Fail safe
    }
}
