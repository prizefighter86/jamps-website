# Auto-Refresh & Manual Refresh Feature

## Overview
Both the **User Profile** and **Developer Profile** pages now feature automatic background refresh and manual refresh capabilities to keep profile data synchronized in real-time.

## Features Implemented

### 1. **Automatic Background Refresh**
- **Interval**: Every 60 seconds (1 minute)
- **Behavior**: Silently fetches the latest profile data from the server without disrupting the user
- **Scope**: Runs continuously while the profile page is open
- **Implementation**: Uses `setInterval` with cleanup on component unmount

### 2. **Manual Refresh Button**
- **Location**: 
  - **User Profile**: Top-right corner next to "Personal Dossier" heading
  - **Developer Profile**: Top-right corner next to the Terminal icon
- **Visual Feedback**: 
  - Spinning animation while refreshing
  - Disabled state during refresh to prevent multiple simultaneous requests
- **Functionality**: Immediately fetches the latest profile data on click

## Technical Implementation

### User Profile (`/dashboard/profile`)

**State Management:**
```typescript
const [refreshing, setRefreshing] = useState(false);
```

**Auto-Refresh Hook:**
```typescript
useEffect(() => {
    const interval = setInterval(() => {
        fetchProfile(true); // Silent refresh
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
}, []);
```

**Manual Refresh Handler:**
```typescript
const handleManualRefresh = async () => {
    setRefreshing(true);
    await fetchProfile();
};
```

**Updated fetchProfile:**
```typescript
const fetchProfile = async (silent = false) => {
    if (!silent) setLoading(true);
    // ... fetch logic
    setRefreshing(false);
};
```

### Developer Profile (`/developer/dashboard/profile`)

**State Management:**
```typescript
const [refreshing, setRefreshing] = useState(false);
```

**Auto-Refresh Hook:**
```typescript
useEffect(() => {
    const interval = setInterval(() => {
        const stored = sessionStorage.getItem('jamps_developer');
        if (stored) {
            const dev = JSON.parse(stored);
            fetchProfile(dev.email, true); // Silent refresh
        }
    }, 60000);

    return () => clearInterval(interval);
}, []);
```

**Manual Refresh Handler:**
```typescript
const handleManualRefresh = async () => {
    if (currentDeveloper) {
        setRefreshing(true);
        await fetchProfile(currentDeveloper.email);
    }
};
```

## User Experience

### Automatic Refresh Behavior
1. User opens profile page
2. Initial profile data loads
3. Every 60 seconds, the system:
   - Fetches latest data from the server
   - Updates form fields if data has changed
   - Does NOT show loading spinner (silent refresh)
   - Does NOT interrupt user if they're typing

### Manual Refresh Behavior
1. User clicks the refresh button (circular arrow icon)
2. Button shows spinning animation
3. Latest profile data is fetched
4. Form fields update with new data
5. Spinning animation stops
6. Button becomes clickable again

## Benefits

### For Users
- **Always Up-to-Date**: Profile changes made in one portal automatically appear in the other
- **No Page Reload**: Data refreshes without losing form state or navigation
- **Visual Control**: Manual refresh button provides immediate feedback

### For Developers
- **Real-Time Sync**: Changes made by other developers or admin tools are visible within 60 seconds
- **Debugging**: Manual refresh helps verify that profile updates are persisting correctly
- **Session Persistence**: Auto-refresh maintains session validity

## Use Cases

### Scenario 1: Cross-Portal Updates
1. User updates their bio in the User portal
2. User switches to Developer portal
3. Within 60 seconds, the bio automatically updates in the Developer profile
4. Or user can click refresh button for immediate update

### Scenario 2: Team Collaboration
1. Admin updates a developer's access level
2. Developer is viewing their profile
3. Within 60 seconds, the new access level appears
4. Developer can verify changes without manual page refresh

### Scenario 3: Profile Picture Upload
1. User uploads a new profile picture
2. Image is saved to GitHub
3. User clicks manual refresh to see the updated avatar URL
4. Avatar preview updates immediately

## Performance Considerations

- **Silent Refresh**: Background refreshes don't show loading spinners to avoid UI disruption
- **Cleanup**: Intervals are properly cleared when component unmounts to prevent memory leaks
- **Conditional Execution**: Developer auto-refresh checks for session storage before fetching
- **Debouncing**: Manual refresh button is disabled during refresh to prevent spam

## Status
✅ Auto-refresh implemented for User profile (60-second interval)
✅ Auto-refresh implemented for Developer profile (60-second interval)
✅ Manual refresh button added to User profile
✅ Manual refresh button added to Developer profile
✅ Visual feedback (spinning animation) implemented
✅ Silent refresh mode (no loading spinner for background updates)
✅ Proper cleanup on component unmount
