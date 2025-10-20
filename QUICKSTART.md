# 🚀 Quick Start Guide - Digestive Reminders

**Get up and running in 5 minutes!**

---

## Step 1: Create Supabase Project (2 minutes)

1. Go to **[supabase.com](https://supabase.com)** and sign up/login
2. Click **"New Project"**
3. Fill in:
   - **Name:** `digestive-reminders` (or any name)
   - **Database Password:** (save this!)
   - **Region:** Choose closest to you
4. Click **"Create new project"**
5. Wait 1-2 minutes for setup to complete

---

## Step 2: Set Up Database (1 minute)

1. In your Supabase project, click **"SQL Editor"** in left sidebar
2. Click **"New query"**
3. Copy **ALL** content from `supabase-schema.sql` file
4. Paste into the SQL editor
5. Click **"Run"** button
6. You should see: ✅ `Database schema setup complete!`

---

## Step 3: Get Your API Credentials (30 seconds)

1. Click **"Settings"** (gear icon) in left sidebar
2. Click **"API"** in the settings menu
3. You'll see two important values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)
4. Keep this page open - you'll need these in the next step!

---

## Step 4: Configure the App (30 seconds)

1. Open `app.js` in a text editor (Notepad, VS Code, etc.)
2. Find lines 11-14 at the top:
   ```javascript
   const SUPABASE_CONFIG = {
       url: 'YOUR_SUPABASE_URL_HERE',
       anonKey: 'YOUR_SUPABASE_ANON_KEY_HERE'
   };
   ```
3. Replace with your actual credentials:
   ```javascript
   const SUPABASE_CONFIG = {
       url: 'https://xxxxx.supabase.co',  // Your Project URL
       anonKey: 'eyJhbGc...'  // Your anon public key
   };
   ```
4. **Save the file**

---

## Step 5: Run the App! (10 seconds)

1. Simply **double-click** `index.html`
2. It will open in your web browser
3. You should see the beautiful login page! 🌿

---

## Step 6: Create Your First Account

1. Click the **"Sign Up"** tab
2. Enter:
   - **Your Name:** (e.g., "Shivang")
   - **Email:** (e.g., "yourname@example.com")
   - **Password:** (minimum 6 characters)
3. Click **"Sign Up"**
4. You're in! 🎉

---

## Step 7: Create Your First Task

1. Click the **"+"** floating button (bottom-right)
2. Fill in:
   - **Task Title:** "Take Digestive Enzyme"
   - **Notes:** "With breakfast"
   - **Task Date:** Today's date
   - **Task Time:** 1 hour from now
   - **Remind me before:** 10 minutes before (default)
3. Click **"Save Task"**
4. Your first reminder is set! ✓

---

## 🎯 What's Next?

### Test the Reminder System

1. Create a task with time set to **2 minutes from now**
2. Set reminder to **1 minute before**
3. Wait and watch - you'll get a popup notification! 🔔

### Try These Features

- ✅ Mark tasks as done by clicking them
- ⏰ Snooze tasks from the main card
- ✏️ Edit tasks using the edit icon
- 📱 Open on your phone - it's fully responsive!

### Demo Data (Optional)

Want to see the app with sample data?

1. Open `app.js`
2. Go to line ~668
3. Uncomment this line:
   ```javascript
   document.getElementById('devModeBtn').classList.remove('hidden');
   ```
4. Refresh the page
5. Click the "🛠️ Dev" button (bottom-left)
6. Demo tasks will be inserted!

---

## 🆘 Troubleshooting

### "Couldn't connect to Supabase"
- ❌ **Problem:** Wrong API credentials
- ✅ **Solution:** Double-check your URL and key in `app.js`

### App opens but login fails
- ❌ **Problem:** Database schema not set up
- ✅ **Solution:** Re-run the SQL from `supabase-schema.sql`

### Realtime not working
- ⚠️ **Note:** App automatically falls back to polling (30 sec refresh)
- ✅ **Check:** Verify last line of SQL ran: `ALTER PUBLICATION supabase_realtime ADD TABLE tasks;`

### Tasks not showing
- ❌ **Problem:** RLS policies not enabled
- ✅ **Solution:** Make sure you ran the COMPLETE SQL schema (all RLS policies)

---

## 📱 Deploy Your App (Optional)

### Option 1: GitHub Pages (Free)

```bash
1. Create a GitHub account (if you don't have one)
2. Create a new repository
3. Upload all files (index.html, styles.css, app.js)
4. Go to Settings → Pages
5. Select main branch → Save
6. Your app is live at: https://yourusername.github.io/repo-name
```

### Option 2: Netlify Drop (Easiest)

```bash
1. Go to: https://app.netlify.com/drop
2. Drag your entire folder onto the page
3. Done! Your app is live instantly
4. You get a URL like: https://random-name.netlify.app
```

### Option 3: Vercel (Fast)

```bash
1. Go to: https://vercel.com
2. Sign up with GitHub
3. Import your repository
4. Deploy! (automatic)
```

---

## 💡 Pro Tips

1. **Bookmark Your App:** Add it to your phone's home screen for easy access
2. **Set Regular Reminders:** Create recurring tasks manually (e.g., daily enzyme at 9 AM)
3. **Use Descriptive Notes:** Add dosage info or special instructions
4. **Check Before Meals:** Set reminders 15-30 minutes before meal times
5. **Don't Forget to Mark Done:** Keep your lists organized!

---

## 🎨 Customization Ideas

### Change Colors

Edit `styles.css` (line 23-28):

```css
--status-pending: #f56565;    /* Red */
--status-upcoming: #ecc94b;   /* Yellow */
--status-done: #48bb78;       /* Green */
```

### Change Reminder Check Frequency

Edit `app.js` (line ~725):

```javascript
// Check every 30 seconds (change to 60000 for every minute)
reminderCheckInterval = setInterval(checkReminders, 30000);
```

---

## 📚 More Help

- **Full Documentation:** See `README.md`
- **Database Schema:** See `supabase-schema.sql`
- **Supabase Docs:** [supabase.com/docs](https://supabase.com/docs)

---

## ✅ Checklist

Before you start, make sure you have:

- [ ] Created Supabase project
- [ ] Run the complete SQL schema
- [ ] Copied API credentials to `app.js`
- [ ] Saved `app.js` with your credentials
- [ ] Opened `index.html` in browser
- [ ] Created your first account
- [ ] Added your first task

**All checked? You're all set! Enjoy your Digestive Reminders app! 🌿✨**

---

**Created by Shivang** with ❤️ for digestive health
