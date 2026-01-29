import { db } from './db';

export async function recordMetric(type: string, category: string, value: string, unit?: string) {
    // Build Marker: JAMPS_CENTRAL_TELEMETRY_V1
    try {
        await (db as any).systemMetric.create({
            data: {
                type,
                category,
                value,
                unit,
                timestamp: new Date()
            }
        });
    } catch (error) {
        console.error(`Failed to record metric ${type}:${category}:`, error);
    }
}

export async function getLatestMetrics(type: string) {
    try {
        const metrics = await (db as any).systemMetric.findMany({
            where: { type },
            orderBy: { timestamp: 'desc' },
            take: 20 // Get last 20 records for trends
        });
        return metrics;
    } catch (error) {
        console.error(`Failed to fetch metrics for ${type}:`, error);
        return [];
    }
}

export async function getDatabaseStats() {
    try {
        const stats = await (db as any).systemMetric.findMany({
            where: { type: 'DATABASE' },
            orderBy: { timestamp: 'desc' },
            take: 5
        });

        const result: Record<string, any> = {};
        stats.forEach((m: any) => {
            if (!result[m.category]) {
                result[m.category] = { value: m.value, unit: m.unit, timestamp: m.timestamp };
            }
        });

        return result;
    } catch (error) {
        console.error("Failed to fetch database stats:", error);
        return {};
    }
}


export async function getGitHubOrgStorage() {
    try {
        const { Octokit } = await import('octokit');
        const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
        const orgName = process.env.GITHUB_ORG || 'JAMPS-Ltd';

        const { data: repos } = await octokit.request('GET /orgs/{org}/repos', {
            org: orgName,
            per_page: 100
        });
        const totalRepoSizeKB = repos.reduce((acc: number, repo: any) => acc + (repo.size || 0), 0);
        return (totalRepoSizeKB / (1024 * 1024)).toFixed(3); // Result in GB
    } catch (e) {
        console.error('Failed to fetch GitHub storage:', e);
        return '0.000';
    }
}
