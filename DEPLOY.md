# Deployment Guide (Vercel)

This application is built with Vite and React, making it perfect for deployment on Vercel.

## 1. Safety Checks (Already Completed)
We have performed the following checks to ensure your application is safe to deploy:
- [x] **Sensitive Files**: `.env` and `.env.*` files have been added to `.gitignore` to prevent them from being uploaded to public repositories.
- [x] **Code Layout**: Verified that secrets are not hardcoded in the source files.
- [x] **Supabase Security**: The app uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. These are designed to be exposed to the client, **provided that Row Level Security (RLS) is enabled** on your Supabase tables.

## 2. Prerequisites
- A GitHub account.
- A [Vercel](https://vercel.com) account (Free).
- Your Supabase project URL and Anon Key.

## 3. How to Deploy

### Step A: Push to GitHub
1. Create a new repository on GitHub.
2. Push your current code to this repository.

### Step B: Import to Vercel
1. Log in to your Vercel dashboard.
2. Click **"Add New..."** -> **"Project"**.
3. Select your GitHub repository (`locationgame`).
4. Vercel will automatically detect `Vite` as the framework.

### Step C: Environment Variables (Crucial)
Before clicking "Deploy", you typically need to add your environment variables. 
**However**, for the **free** tier of Supabase/Vercel, you often just paste them in the Vercel UI.

1. In the "Configure Project" screen, look for **"Environment Variables"**.
2. Add the following from your local `.env` file:
   - **Name**: `VITE_SUPABASE_URL`
     - **Value**: (Your Supabase URL, e.g., `https://xyz.supabase.co`)
   - **Name**: `VITE_SUPABASE_ANON_KEY`
     - **Value**: (Your long Anon Key string)

> **Note**: Do NOT add your `SERVICE_ROLE_KEY` here or anywhere in the client-side code.

### Step D: Deploy
1. Click **"Deploy"**.
2. Wait for the build to finish (usually < 1 minute).
3. Your app will be live at a `*.vercel.app` URL!

## 4. Post-Deployment Verification
1. Open the deployed URL.
2. Check the browser console (`F12`) for any connection errors to Supabase.
3. Test logging in or starting a quest to ensure the database connection works.

## Troubleshooting
- **404 on Refresh**: Vercel usually handles Vite routing automatically, but if you get 404s when refreshing on a subpage (like `/quest/123`), you may need to add a `vercel.json` rewrite rule. (Usually not needed for basic setups).
