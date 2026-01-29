# Security Audit Logging System - Implementation Guide

## Overview
This document explains how to properly log developer actions in the security audit system.

## Log Structure

### Display Order
When a developer performs an action (module creation, deletion, edit, or code review), the log displays information in this order:

1. **Title Line**: Action name + Developer username
2. **Second Line**: Affected user + Module name (for module/review actions)
3. **Info Box**: Detailed changes made

## Required Information Flow

### Step 1: Get Developer Credentials
```typescript
// Get the current developer's credentials from session storage
const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
const developerUsername = currentDev.username;
```

### Step 2: Identify the Action
Determine what action the developer is performing:
- `Repository Addition` - Creating a new module
- `Repository Edit` - Editing an existing module
- `Repository Deletion` - Deleting a module
- `Code Review Sent` - Sending a code review

### Step 3: Capture Changes
Track what changes were made:
- For **Creation**: Module name, initial settings
- For **Edit**: Old values → New values (name, description, language, etc.)
- For **Deletion**: Module name, reason for deletion
- For **Code Review**: Review content/feedback

### Step 4: Identify Module Owner
Determine which user owns the module being affected:
```typescript
// Example: Get from the repository/module data
const affectedUser = repository.creatorUsername;
```

### Step 5: Log the Action
Use the helper functions to log with proper structure:
```typescript
import { logModuleEdit } from '@/utils/securityAuditLogger';

await logModuleEdit(
    developerUsername,
    affectedUser,
    moduleName,
    oldValues,
    newValues
);
```

## Detailed Examples

### Example 1: Module Creation
```typescript
// When creating a new module
const handleCreateModule = async (moduleData: any) => {
    // 1. Get developer credentials
    const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
    
    // 2. Create the module (your existing logic)
    const response = await fetch('/api/repositories/create', {
        method: 'POST',
        body: JSON.stringify(moduleData)
    });
    
    // 3. Log the action
    if (response.ok) {
        await logModuleCreation(
            currentDev.username,           // Developer who created it
            moduleData.creatorUsername,    // User who will own it
            moduleData.name,               // Module name
            `Language: ${moduleData.language}, Visibility: ${moduleData.visibility}`
        );
    }
};
```

### Example 2: Module Edit
```typescript
// When editing a module
const handleEditModule = async (moduleId: string, oldData: any, newData: any) => {
    // 1. Get developer credentials
    const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
    
    // 2. Update the module (your existing logic)
    const response = await fetch(`/api/repositories/${moduleId}`, {
        method: 'PUT',
        body: JSON.stringify(newData)
    });
    
    // 3. Log the action with detailed changes
    if (response.ok) {
        await logModuleEdit(
            currentDev.username,           // Developer making the change
            oldData.creatorUsername,       // Module owner
            oldData.name,                  // Module name
            {
                name: oldData.name,
                description: oldData.description,
                language: oldData.language,
                visibility: oldData.visibility
            },
            {
                name: newData.name,
                description: newData.description,
                language: newData.language,
                visibility: newData.visibility
            }
        );
    }
};
```

### Example 3: Module Deletion
```typescript
// When deleting a module
const handleDeleteModule = async (module: any, reason: string) => {
    // 1. Get developer credentials
    const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
    
    // 2. Delete the module (your existing logic)
    const response = await fetch(`/api/repositories/${module.id}`, {
        method: 'DELETE'
    });
    
    // 3. Log the action
    if (response.ok) {
        await logModuleDeletion(
            currentDev.username,           // Developer who deleted it
            module.creatorUsername,        // Module owner
            module.name,                   // Module name
            reason                         // Reason for deletion
        );
    }
};
```

### Example 4: Code Review
```typescript
// When sending a code review
const handleSendReview = async (review: any) => {
    // 1. Get developer credentials
    const currentDev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
    
    // 2. Send the review (your existing logic)
    const response = await fetch('/api/reviews/send', {
        method: 'POST',
        body: JSON.stringify(review)
    });
    
    // 3. Log the action
    if (response.ok) {
        await logCodeReviewSent(
            currentDev.username,           // Developer sending review
            review.recipientUsername,      // User receiving review
            review.moduleName,             // Module being reviewed
            review.feedback                // Review content
        );
    }
};
```

## Log Display Format

### What the User Sees:

#### Module Edit Example:
```
Repository Edit                    DEV: sarah_dev
USER: john_doe    MODULE: my-awesome-project

┌─────────────────────────────────────────────────┐
│ Name: "my-awesome-project" → "my-super-project" │
│ Description: "Old desc" → "New desc"            │
│ Language: "JavaScript" → "TypeScript"           │
└─────────────────────────────────────────────────┘

DEVELOPER DASHBOARD
```

#### Code Review Example:
```
Code Review Sent                   DEV: sarah_dev
USER: john_doe    MODULE: react-calculator

┌─────────────────────────────────────────────────┐
│ Code review sent for "react-calculator":        │
│ Great work! Consider adding error handling      │
│ in the API calls.                               │
└─────────────────────────────────────────────────┘

DEVELOPER DASHBOARD
```

## Integration Points

### Where to Add Logging:

1. **Repository Management** (`src/app/developer/dashboard/page.tsx`)
   - After successful module creation
   - After successful module edit
   - After successful module deletion

2. **Code Review System**
   - After sending a review to a user

3. **Product Requests**
   - After updating request status

4. **Grievances**
   - After resolving a grievance

## Important Notes

1. **Always log AFTER successful action** - Don't log if the action fails
2. **Include meaningful details** - The changes field should be descriptive
3. **Use correct event names** - Must match exactly: 'Repository Addition', 'Repository Edit', 'Repository Deletion', 'Code Review Sent'
4. **Set appropriate log levels**:
   - INFO: Normal operations (create, edit, reviews)
   - WARNING: Deletions
   - CRITICAL: Security-related issues

## Testing

To test the logging system:

1. Log in as a developer
2. Perform an action (create/edit/delete module)
3. Navigate to Security Audits → Dev Activity
4. Verify the log appears with correct information in the right order

## API Endpoint

The logging uses the `/api/security/log` endpoint. Make sure this endpoint exists and accepts:

```typescript
{
    event: string;        // e.g., 'Repository Edit'
    username: string;     // Developer username
    level: string;        // 'INFO', 'WARNING', 'CRITICAL'
    origin: string;       // 'Developer Dashboard'
    details: string;      // JSON stringified object with affectedUser, moduleName, changes
}
```
