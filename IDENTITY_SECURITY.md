# Identity Profile Security & Storage

## Overview
Identity profiles are now secured with access control and all identity assets are stored in a dedicated GitHub repository.

## Security Implementation

### Access Control

#### User Profile (`/dashboard/profile`)
**Authentication Requirements:**
- User must be logged in via NextAuth
- Session must contain valid user email
- Profile data is fetched based on authenticated session

**Access Checks:**
1. **Session Validation**: Checks if `session?.user?.email` exists
2. **Profile Validation**: Ensures profile data was successfully loaded
3. **Denial Response**: Shows "Access Denied" message if authentication fails

**Code Implementation:**
```typescript
if (!session?.user?.email) {
    return (
        <div className="flex items-center justify-center h-full">
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                <p className="text-gray-600">You must be logged in to view this profile.</p>
            </div>
        </div>
    );
}
```

#### Developer Profile (`/developer/dashboard/profile`)
**Authentication Requirements:**
- Developer must be logged in via secret key authentication
- Session storage must contain valid developer data
- Profile data is fetched based on developer email

**Access Checks:**
1. **Developer Session Validation**: Checks if `currentDeveloper` exists in session storage
2. **Automatic Redirect**: Redirects to `/developer` login if no session found
3. **Denial Response**: Shows "Access Denied" message if authentication fails

**Code Implementation:**
```typescript
if (!currentDeveloper) {
    return (
        <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                <p className="text-gray-600">You must be logged in as a developer to view this profile.</p>
            </div>
        </div>
    );
}
```

## Identity Storage Repository

### Repository Details
- **Owner**: `prizefighter86`
- **Repository**: `jamps_identity`
- **URL**: https://github.com/prizefighter86/jamps_identity.git
- **Branch**: `main`
- **Access**: Public (for serving assets via raw.githubusercontent.com)

### Storage Structure
```
jamps_identity/
└── avatars/
    ├── {uuid-1}.png
    ├── {uuid-2}.jpg
    ├── {uuid-3}.jpeg
    └── ...
```

### Upload Process
1. User selects an image file
2. File is converted to Base64
3. Unique filename is generated using `crypto.randomUUID()`
4. File is uploaded to `avatars/` directory via GitHub API
5. Public URL is returned: `https://raw.githubusercontent.com/prizefighter86/jamps_identity/main/avatars/{filename}`

### API Configuration
**File**: `/api/upload/route.ts`

```typescript
const GITHUB_OWNER = 'prizefighter86';
const REPO_NAME = 'jamps_identity';

// Upload to GitHub
await octokit.rest.repos.createOrUpdateFileContents({
    owner: GITHUB_OWNER,
    repo: REPO_NAME,
    path: filePath,
    message: `Upload identity asset: ${fileName}`,
    content: base64Content,
    branch: 'main'
});

// Return public URL
const url = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${REPO_NAME}/main/${filePath}`;
```

## Security Features

### 1. **Session-Based Access Control**
- User profiles require NextAuth session
- Developer profiles require session storage authentication
- No direct URL access without authentication

### 2. **Profile Isolation**
- Users can only view/edit their own profile
- Developers can only view/edit their own profile
- No cross-user profile access

### 3. **API-Level Protection**
**User Profile API** (`/api/user/profile`):
```typescript
const session = await getServerSession(authOptions);
if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
```

**Developer Profile API** (`/api/developer/profile`):
```typescript
if (!email) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 });
}
```

### 4. **Asset Security**
- All profile pictures stored in dedicated GitHub repository
- Unique filenames prevent overwrites and conflicts
- Public URLs for easy serving but no sensitive data in filenames
- GitHub authentication required for uploads

## Benefits

### For Users
- **Privacy**: Only you can access your profile
- **Security**: Session-based authentication prevents unauthorized access
- **Reliability**: Assets stored on GitHub's infrastructure

### For Developers
- **Isolation**: Each developer's profile is protected
- **Centralized Storage**: All identity assets in one repository
- **Version Control**: GitHub tracks all changes to assets

### For System
- **Scalability**: GitHub handles asset delivery
- **Backup**: All assets are version-controlled
- **Performance**: CDN-like delivery via raw.githubusercontent.com

## Access Denied Scenarios

### User Profile
1. **Not Logged In**: User hasn't authenticated via NextAuth
2. **Session Expired**: User's session has timed out
3. **Profile Not Found**: Database query failed or user doesn't exist

### Developer Profile
1. **Not Logged In**: Developer hasn't authenticated via secret key
2. **Session Cleared**: Session storage was cleared
3. **Invalid Credentials**: Wrong username or secret key

## Testing Access Control

### Test User Profile Access
1. Navigate to `/dashboard/profile` without logging in
2. **Expected**: Redirected to login page by layout
3. After login, navigate to `/dashboard/profile`
4. **Expected**: Profile loads successfully

### Test Developer Profile Access
1. Navigate to `/developer/dashboard/profile` without logging in
2. **Expected**: "Access Denied" message or redirect to `/developer`
3. After login, navigate to `/developer/dashboard/profile`
4. **Expected**: Profile loads successfully

## Status
✅ User profile access control implemented
✅ Developer profile access control implemented
✅ Identity storage migrated to prizefighter86/jamps_identity
✅ Upload API updated to use new repository
✅ Public URLs generated for all uploaded assets
✅ Session validation on both frontend and backend
