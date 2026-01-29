# Profile Synchronization System

## Overview
The JAMPS platform now features **bidirectional profile synchronization** between User and Developer accounts that share the same username.

## How It Works

### Synchronized Fields
When a user with username "naveen" updates their profile in either portal, the following fields automatically sync to the other portal:

- **name** - Display name
- **bio** - Personal/operational biography
- **avatarUrl** - Profile picture URL (GitHub-hosted)
- **location** - Geographic location
- **website** - Personal website URL
- **githubUrl** - GitHub profile URL
- **skills** - Comma-separated skills list

### Synchronization Flow

#### User → Developer Sync
1. User logs into `/dashboard/profile` via NextAuth
2. Updates profile fields and clicks "Update Profile"
3. API route `/api/user/profile` (PATCH):
   - Updates the User table
   - Checks if a Developer record exists with matching username
   - If found, syncs all shared fields to the Developer table

#### Developer → User Sync
1. Developer logs into `/developer/dashboard/profile` via secret key
2. Updates profile fields and clicks "Sync Identity"
3. API route `/api/developer/profile` (PATCH):
   - Updates the Developer table
   - Checks if a User record exists with matching username
   - If found, syncs all shared fields to the User table

### Database Schema
Both tables now contain identical profile fields:

```prisma
model User {
  // ... auth fields
  bio         String?
  avatarUrl   String?
  location    String?
  website     String?
  githubUrl   String?
  skills      String?
}

model Developer {
  // ... auth fields
  bio         String?
  avatarUrl   String?
  location    String?
  website     String?
  githubUrl   String?
  skills      String?
}
```

## Testing the Feature

### Scenario 1: User Updates First
1. Create a user account with username "testuser"
2. Login to `/dashboard/profile`
3. Update profile with:
   - Name: "Test User"
   - Bio: "Software Engineer"
   - Location: "San Francisco"
   - GitHub: "github.com/testuser"
   - Skills: "React, TypeScript"
4. Save the profile
5. Login to `/developer` with username "testuser" and secret `#sarahsps`
6. Navigate to `/developer/dashboard/profile`
7. **Verify**: All fields are pre-populated with the same values

### Scenario 2: Developer Updates First
1. Login to `/developer` with username "devuser" and secret `#sarahsps`
2. Navigate to `/developer/dashboard/profile`
3. Update profile with:
   - Name: "Dev User"
   - Bio: "Full Stack Developer"
   - Location: "New York"
   - Website: "https://devuser.com"
   - Skills: "Node.js, Python"
4. Click "Sync Identity"
5. Logout and create a regular user account with username "devuser"
6. Login to `/dashboard/profile`
7. **Verify**: All fields are pre-populated with the same values

## Key Benefits

1. **Unified Identity**: Users maintain a single identity across both portals
2. **Seamless Transition**: Developers who are also users don't need to re-enter information
3. **Data Consistency**: Profile information stays synchronized automatically
4. **Cloud-Hosted Assets**: Profile pictures are stored on GitHub for global accessibility

## Technical Implementation

### API Routes
- `/api/user/profile` - GET/PATCH for user profiles
- `/api/developer/profile` - GET/PATCH for developer profiles
- Both routes include cross-table sync logic

### Frontend Components
- `/dashboard/profile/page.tsx` - User profile editor
- `/developer/dashboard/profile/page.tsx` - Developer profile editor
- Both forms include all synchronized fields

### Synchronization Logic
```typescript
// Example from /api/user/profile PATCH
const updatedUser = await db.user.update({ /* ... */ });

// Sync to Developer if exists
const developer = await db.developer.findUnique({
    where: { username: updatedUser.username }
});

if (developer) {
    await db.developer.update({
        where: { username: updatedUser.username },
        data: { name, bio, avatarUrl, location, website, githubUrl, skills }
    });
}
```

## Status
✅ Database schema updated
✅ API routes implemented with sync logic
✅ User profile UI updated with new fields
✅ Developer profile UI updated with new fields
✅ Profile picture upload integrated (GitHub-hosted)
✅ Bidirectional synchronization active
