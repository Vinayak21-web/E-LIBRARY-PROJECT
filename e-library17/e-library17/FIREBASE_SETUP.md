# Firebase Setup Guide for E-Library

## Fixing Google Sign-in Error (auth/unauthorized-domain)

### Step 1: Add Authorized Domains

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **e-library-b5a58**
3. Click **Authentication** in the left sidebar
4. Click **Sign-in method** tab
5. Click on **Google**
6. Scroll down to **Authorized domains**
7. Click **Add domain** and add:
   - `localhost` (for local development)
   - `127.0.0.1` (alternative for local)
   - Your actual domain when deployed (e.g., `yourapp.web.app`)

### Step 2: Enable Google Sign-in

1. In the same Google sign-in settings page
2. Make sure **Enable** toggle is ON
3. Select an email address for public-facing name
4. Click **Save**

### Step 3: Enable Email/Password Sign-in

1. Go back to **Sign-in method**
2. Click on **Email/Password**
3. Enable **Email/Password** toggle
4. Enable **Email link (passwordless sign-in)** if needed
5. Click **Save**

### Step 4: Create Firestore Database

1. Click **Firestore Database** in the left sidebar
2. Click **Create database**
3. Choose **Start in test mode** (for development)
4. Select a location close to your users
5. Click **Enable**

### Step 5: Enable Storage

1. Click **Storage** in the left sidebar
2. Click **Get started**
3. Choose **Start in test mode**
4. Click **Next**
5. Select a location
6. Click **Done**

## Testing

After completing these steps:

1. Run `node server.js`
2. Open `http://localhost:3000`
3. Try signing in with Google

## Admin Login

- **Email**: admin@elibrary.com
- **Password**: admin123

Access admin panel via the Admin link in footer or select "Admin" from the login modal.

## Troubleshooting

### If you still get errors:

1. **Clear browser cache**: Ctrl+Shift+Delete (Cmd+Shift+Delete on Mac)

2. **Check browser console**: Press F12, go to Console tab

3. **Verify Firebase config**: Make sure your firebase.js config matches the one in Firebase Console

4. **Check if services are enabled**: All three (Auth, Firestore, Storage) must be enabled
