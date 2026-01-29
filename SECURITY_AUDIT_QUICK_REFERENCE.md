# Security Audit System - Quick Reference

## 📋 Log Display Structure

```
┌─────────────────────────────────────────────────────────────┐
│ [ACTION NAME]                        DEV: [developer_name]  │  ← Line 1: Action + Developer
├─────────────────────────────────────────────────────────────┤
│ USER: [user_name]    MODULE: [module_name]                  │  ← Line 2: User + Module (for module/review actions)
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ [Detailed changes made]                                 │ │  ← Info Box: Specific changes
│ │ - Old value → New value                                 │ │
│ │ - What was created/deleted/reviewed                     │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ DEVELOPER DASHBOARD                                         │  ← Origin
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Action Flow

### 1. Module Creation
```
Developer creates module
    ↓
Check: Who is the developer? (from session)
    ↓
Check: What action? (Repository Addition)
    ↓
Check: What changes? (Module name, settings)
    ↓
Check: Who owns it? (User who will own the module)
    ↓
Log: Repository Addition | DEV: sarah | USER: john | MODULE: my-project | CHANGES: Created with React
```

### 2. Module Edit
```
Developer edits module
    ↓
Check: Who is the developer? (from session)
    ↓
Check: What action? (Repository Edit)
    ↓
Check: What changes? (Old values → New values)
    ↓
Check: Who owns it? (Module owner)
    ↓
Log: Repository Edit | DEV: sarah | USER: john | MODULE: my-project | CHANGES: Name: "old" → "new"
```

### 3. Module Deletion
```
Developer deletes module
    ↓
Check: Who is the developer? (from session)
    ↓
Check: What action? (Repository Deletion)
    ↓
Check: What changes? (Module deleted + reason)
    ↓
Check: Who owns it? (Module owner)
    ↓
Log: Repository Deletion | DEV: sarah | USER: john | MODULE: my-project | CHANGES: Deleted. Reason: User request
```

### 4. Code Review
```
Developer sends review
    ↓
Check: Who is the developer? (from session)
    ↓
Check: What action? (Code Review Sent)
    ↓
Check: What changes? (Review content)
    ↓
Check: Who receives it? (User receiving review)
    ↓
Log: Code Review Sent | DEV: sarah | USER: john | MODULE: my-project | CHANGES: Great work! Add tests.
```

## 📝 Required Data Structure

### For Module Actions (Create/Edit/Delete):
```json
{
  "event": "Repository Addition|Edit|Deletion",
  "username": "developer_username",
  "level": "INFO|WARNING",
  "origin": "Developer Dashboard",
  "details": {
    "affectedUser": "user_who_owns_module",
    "moduleName": "name_of_module",
    "changes": "Detailed description of changes"
  }
}
```

### For Code Review:
```json
{
  "event": "Code Review Sent",
  "username": "developer_username",
  "level": "INFO",
  "origin": "Developer Dashboard",
  "details": {
    "affectedUser": "user_receiving_review",
    "moduleName": "module_being_reviewed",
    "changes": "Review content/feedback"
  }
}
```

### For Status Updates:
```json
{
  "event": "Product Status Update",
  "username": "developer_username",
  "level": "INFO",
  "origin": "Developer Dashboard",
  "details": {
    "affectedUser": "user_who_made_request",
    "changes": "Status: Pending → Approved"
  }
}
```

## 🎯 Quick Implementation Checklist

- [ ] Import logging helper: `import { logModuleEdit } from '@/utils/securityAuditLogger'`
- [ ] Get developer credentials: `const dev = JSON.parse(sessionStorage.getItem('jamps_developer'))`
- [ ] Identify affected user: `const owner = module.creatorUsername`
- [ ] Capture changes: `const changes = { old: {...}, new: {...} }`
- [ ] Call logging function AFTER successful action
- [ ] Test in Security Audits → Dev Activity tab

## 🔍 Where to Add Logging

| Location | Action | Function to Use |
|----------|--------|----------------|
| Repository creation | After module created | `logModuleCreation()` |
| Repository edit | After module updated | `logModuleEdit()` |
| Repository deletion | After module deleted | `logModuleDeletion()` |
| Code review | After review sent | `logCodeReviewSent()` |
| Product request | After status updated | `logProductStatusUpdate()` |
| Grievance | After resolved | `logGrievanceResolution()` |

## 💡 Example Usage

```typescript
// In your repository edit handler
const handleEdit = async (repoId, newData) => {
    const dev = JSON.parse(sessionStorage.getItem('jamps_developer') || '{}');
    const oldData = repositories.find(r => r.id === repoId);
    
    // Update repository
    const response = await updateRepository(repoId, newData);
    
    // Log the action
    if (response.ok) {
        await logModuleEdit(
            dev.username,              // Developer
            oldData.creatorUsername,   // Module owner
            oldData.name,              // Module name
            { name: oldData.name, description: oldData.description },
            { name: newData.name, description: newData.description }
        );
    }
};
```

## 🎨 Visual Result

After logging, the Security Audits page will show:

```
Repository Edit                    DEV: sarah_dev
USER: john_doe    MODULE: my-awesome-project

┌─────────────────────────────────────────────────┐
│ Name: "my-awesome-project" → "my-super-project" │
│ Description: "Old desc" → "New description"     │
└─────────────────────────────────────────────────┘

DEVELOPER DASHBOARD                    2:30 PM
```

---

**Remember**: Always log AFTER the action succeeds, not before!
