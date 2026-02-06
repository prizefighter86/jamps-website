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
