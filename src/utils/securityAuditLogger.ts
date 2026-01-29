/**
 * Security Audit Logging Helper Functions
 * 
 * This file contains helper functions to properly log developer actions
 * to the security audit system with the correct structure.
 */

/**
 * Log a module creation action
 * 
 * @param developerUsername - The username of the developer creating the module
 * @param affectedUser - The username of the user who owns/will own the module
 * @param moduleName - The name of the module being created
 * @param additionalDetails - Any additional details about the creation
 */
export async function logModuleCreation(
    developerUsername: string,
    affectedUser: string,
    moduleName: string,
    additionalDetails?: string
) {
    const details = {
        affectedUser: affectedUser,
        moduleName: moduleName,
        changes: `Repository "${moduleName}" created${additionalDetails ? '. ' + additionalDetails : ''}`
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Repository Addition',
            username: developerUsername,
            level: 'INFO',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Log a module edit action
 * 
 * @param developerUsername - The username of the developer editing the module
 * @param affectedUser - The username of the user who owns the module
 * @param moduleName - The name of the module being edited
 * @param oldValues - Object containing old values (e.g., { name: 'old-name', description: 'old desc' })
 * @param newValues - Object containing new values (e.g., { name: 'new-name', description: 'new desc' })
 */
export async function logModuleEdit(
    developerUsername: string,
    affectedUser: string,
    moduleName: string,
    oldValues: Record<string, any>,
    newValues: Record<string, any>
) {
    // Build a detailed change description
    const changes: string[] = [];

    if (oldValues.name !== newValues.name) {
        changes.push(`Name: "${oldValues.name}" → "${newValues.name}"`);
    }
    if (oldValues.description !== newValues.description) {
        changes.push(`Description: "${oldValues.description}" → "${newValues.description}"`);
    }
    if (oldValues.language !== newValues.language) {
        changes.push(`Language: "${oldValues.language}" → "${newValues.language}"`);
    }
    if (oldValues.visibility !== newValues.visibility) {
        changes.push(`Visibility: "${oldValues.visibility}" → "${newValues.visibility}"`);
    }

    const details = {
        affectedUser: affectedUser,
        moduleName: moduleName,
        oldName: oldValues.name,
        newName: newValues.name,
        oldDescription: oldValues.description,
        newDescription: newValues.description,
        changes: changes.join(' | ')
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Repository Edit',
            username: developerUsername,
            level: 'INFO',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Log a module deletion action
 * 
 * @param developerUsername - The username of the developer deleting the module
 * @param affectedUser - The username of the user who owns the module
 * @param moduleName - The name of the module being deleted
 * @param reason - Optional reason for deletion
 */
export async function logModuleDeletion(
    developerUsername: string,
    affectedUser: string,
    moduleName: string,
    reason?: string
) {
    const details = {
        affectedUser: affectedUser,
        moduleName: moduleName,
        changes: `Repository "${moduleName}" deleted${reason ? '. Reason: ' + reason : ''}`
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Repository Deletion',
            username: developerUsername,
            level: 'WARNING',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Log a code review sent action
 * 
 * @param developerUsername - The username of the developer sending the review
 * @param affectedUser - The username of the user receiving the review
 * @param moduleName - The name of the module being reviewed
 * @param reviewContent - The content/summary of the review
 */
export async function logCodeReviewSent(
    developerUsername: string,
    affectedUser: string,
    moduleName: string,
    reviewContent: string
) {
    const details = {
        affectedUser: affectedUser,
        moduleName: moduleName,
        reviewContent: reviewContent,
        changes: `Code review sent for "${moduleName}": ${reviewContent}`
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Code Review Sent',
            username: developerUsername,
            level: 'INFO',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Log a product status update action
 * 
 * @param developerUsername - The username of the developer updating the status
 * @param affectedUser - The username of the user who made the request
 * @param productName - The name of the product/request
 * @param oldStatus - The old status
 * @param newStatus - The new status
 */
export async function logProductStatusUpdate(
    developerUsername: string,
    affectedUser: string,
    productName: string,
    oldStatus: string,
    newStatus: string
) {
    const details = {
        affectedUser: affectedUser,
        changes: `Product request "${productName}" status updated: ${oldStatus} → ${newStatus}`
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Product Status Update',
            username: developerUsername,
            level: 'INFO',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Log a grievance resolution action
 * 
 * @param developerUsername - The username of the developer resolving the grievance
 * @param affectedUser - The username of the user who filed the grievance
 * @param grievanceTitle - The title/subject of the grievance
 * @param resolution - The resolution details
 */
export async function logGrievanceResolution(
    developerUsername: string,
    affectedUser: string,
    grievanceTitle: string,
    resolution: string
) {
    const details = {
        affectedUser: affectedUser,
        changes: `Grievance "${grievanceTitle}" resolved: ${resolution}`
    };

    await fetch('/api/security/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            event: 'Grievance Resolved',
            username: developerUsername,
            level: 'INFO',
            origin: 'Developer Dashboard',
            details: JSON.stringify(details)
        })
    });
}

/**
 * Example usage in your code:
 * 
 * // When a developer creates a module
 * const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
 * await logModuleCreation(
 *     currentDev.username,
 *     'john_doe',  // The user who will own this module
 *     'my-awesome-project',
 *     'Initial setup with React and TypeScript'
 * );
 * 
 * // When a developer edits a module
 * await logModuleEdit(
 *     currentDev.username,
 *     'john_doe',
 *     'my-awesome-project',
 *     { name: 'my-awesome-project', description: 'Old description', language: 'JavaScript' },
 *     { name: 'my-super-project', description: 'New description', language: 'TypeScript' }
 * );
 * 
 * // When a developer deletes a module
 * await logModuleDeletion(
 *     currentDev.username,
 *     'john_doe',
 *     'my-awesome-project',
 *     'User requested deletion'
 * );
 * 
 * // When a developer sends a code review
 * await logCodeReviewSent(
 *     currentDev.username,
 *     'john_doe',
 *     'my-awesome-project',
 *     'Great work! Consider adding error handling in the API calls.'
 * );
 */
