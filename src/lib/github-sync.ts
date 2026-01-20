import fs from 'fs';
import path from 'path';
import { Octokit } from 'octokit';

const IGNORE_DIRS = ['node_modules', '.next', '.git', 'dist', 'build', 'coverage', '.vscode', '.idea'];
const IGNORE_FILES = ['.env', '.env.local', 'package-lock.json', '.DS_Store', 'bun.lockb', 'yarn.lock'];
const MAX_FILES = 100; // Safety limit to prevent overwhelming the API/Timeouts

interface FileEntry {
    path: string;
    content: string;
    encoding: 'utf-8' | 'base64';
}

function isBinaryFile(buffer: Buffer): boolean {
    // Simple heuristic: check for null bytes in the first 8000 bytes
    const chunk = buffer.subarray(0, 8000);
    for (let i = 0; i < chunk.length; i++) {
        if (chunk[i] === 0) return true;
    }
    return false;
}

function getFiles(dir: string, baseDir: string): FileEntry[] {
    let results: FileEntry[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');

        if (entry.isDirectory()) {
            if (IGNORE_DIRS.includes(entry.name)) continue;
            results = results.concat(getFiles(fullPath, baseDir));
        } else {
            if (IGNORE_FILES.includes(entry.name)) continue;

            try {
                const buffer = fs.readFileSync(fullPath);
                const isBinary = isBinaryFile(buffer);

                results.push({
                    path: relPath,
                    content: isBinary ? buffer.toString('base64') : buffer.toString('utf-8'),
                    encoding: isBinary ? 'base64' : 'utf-8'
                });
            } catch (error) {
                console.warn(`Skipping file ${relPath} due to read error:`, error);
            }
        }
    }
    return results;
}

export async function pushProjectToRepo(
    octokit: Octokit,
    owner: string,
    repo: string,
    branch: string = 'main'
) {
    const baseDir = process.cwd();
    let files = getFiles(baseDir, baseDir);

    console.log(`Found ${files.length} files to upload.`);

    if (files.length > MAX_FILES) {
        console.warn(`Too many files (${files.length}). Uploading only first ${MAX_FILES} to avoid timeouts.`);
        files = files.slice(0, MAX_FILES);
    }

    try {
        // 1. Get current commit of branch to identify base tree
        const { data: refData } = await octokit.request('GET /repos/{owner}/{repo}/git/ref/{ref}', {
            owner,
            repo,
            ref: `heads/${branch}`,
        });
        const latestCommitSha = refData.object.sha;

        const { data: commitData } = await octokit.request('GET /repos/{owner}/{repo}/git/commits/{commit_sha}', {
            owner,
            repo,
            commit_sha: latestCommitSha,
        });
        const baseTreeSha = commitData.tree.sha;

        // 2. Create Tree Items (Optimized: Create Blobs in parallel batches)
        const treeItems = [];
        const BATCH_SIZE = 5;

        for (let i = 0; i < files.length; i += BATCH_SIZE) {
            const batch = files.slice(i, i + BATCH_SIZE);
            const promises = batch.map(async (file) => {
                const { data: blob } = await octokit.request('POST /repos/{owner}/{repo}/git/blobs', {
                    owner,
                    repo,
                    content: file.content,
                    encoding: file.encoding,
                });
                return {
                    path: file.path,
                    mode: '100644', // File mode
                    type: 'blob',
                    sha: blob.sha,
                } as const;
            });

            const results = await Promise.all(promises);
            treeItems.push(...results);
        }

        // 3. Create new Tree
        const { data: newTree } = await octokit.request('POST /repos/{owner}/{repo}/git/trees', {
            owner,
            repo,
            base_tree: baseTreeSha,
            tree: treeItems,
        });

        // 4. Create Commit
        const { data: newCommit } = await octokit.request('POST /repos/{owner}/{repo}/git/commits', {
            owner,
            repo,
            message: 'feat: Initial project upload from JAMPS Workspace',
            tree: newTree.sha,
            parents: [latestCommitSha],
        });

        // 5. Update Head
        await octokit.request('PATCH /repos/{owner}/{repo}/git/refs/{ref}', {
            owner,
            repo,
            ref: `heads/${branch}`,
            sha: newCommit.sha,
        });

        return true;
    } catch (error) {
        console.error('Error pushing files to GitHub:', error);
        throw error;
    }
}
