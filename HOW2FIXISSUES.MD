# How To Fix Issues

## Issue 1: Weekly Task Sidebar Won't Move to Left Side

**Problem:** The weekly task sidebar won't move to the left side when user chooses that option.

**Fix:** This is a code bug. The sidebar position logic is inverted. To fix:

1. Open `src/app/page.tsx`
2. Find this line (around line 288):
   ```tsx
   <div className={`flex gap-6 ${sidebarPosition === 'left' ? 'flex-row-reverse' : 'flex-row'}`}>
   ```
3. The logic is backwards. Change it to:
   ```tsx
   <div className={`flex gap-6 ${sidebarPosition === 'left' ? 'flex-row' : 'flex-row-reverse'}`}>
   ```

**Explanation:** When sidebar is on the left, main content should be on the right, so we need `flex-row` (not `flex-row-reverse`).

---

## Issue 2: Use App on Android Phone

**Problem:** I want to use the app on my Android phone.

**Fix:** Deploy the app to Vercel (free) so it's accessible from any device:

### Step 1: Push to GitHub
```bash
cd work-task
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/work-task.git
git push -u origin main
```

### Step 2: Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click "New Project"
3. Import your `work-task` repository
4. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase service role key
   - `RESEND_API_KEY` = your Resend API key
   - `RESEND_FROM_EMAIL` = onboarding@resend.dev
   - `USER_EMAIL` = your email address
   - `JOB_SECRET` = any random string (e.g., `my-secret-123`)
5. Click "Deploy"
6. Your app will be live at `https://work-task-xxx.vercel.app`

### Step 3: Access on Phone
Open the Vercel URL in your Android Chrome browser. You can "Add to Home Screen" to make it feel like a native app.

---

## Issue 3: How to Get App to Send Daily Emails

**Problem:** I signed up for Resend and got a test email. How do I get my app to send daily task emails?

**Fix:** There are two ways:

### Option A: Manual Test (Localhost)
Run this command in PowerShell while your dev server is running:
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/email/morning" -Method POST -Headers @{Authorization="Bearer test-secret"} -ContentType "application/json"
```

### Option B: Automatic Daily Emails (Requires Deployment)

After deploying to Vercel:

1. **Go to your GitHub repo** → Settings → Secrets and variables → Actions
2. **Add these secrets:**
   - `APP_URL` = Your Vercel URL (e.g., `https://work-task-xxx.vercel.app`)
   - `JOB_SECRET` = Same value as in your Vercel environment variables
3. **The GitHub Actions are already configured** in `.github/workflows/`:
   - `morning-email.yml` - Sends at 6:30 AM ET
   - `reschedule-email.yml` - Sends at 5:00 PM ET
   - `nag-email.yml` - Sends at 7:00 PM ET

4. **Test manually:** Go to GitHub → Actions → "Morning Email" → "Run workflow"

### Note on Resend Free Tier
- You MUST use `onboarding@resend.dev` as the sender email (already configured)
- Or verify your own domain at [resend.com/domains](https://resend.com/domains)
- Free tier: 100 emails/day, 3,000 emails/month
