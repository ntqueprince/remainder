# 🌿 Digestive Reminders

**Created by Shivang**

A beautiful, responsive single-page web application for managing your daily digestive health routines with personalized reminders. Built with vanilla JavaScript and powered by Supabase for authentication and real-time database functionality.

---

## ✨ Features

- **🔐 Complete Authentication System**
  - Sign up with name, email, and password
  - Login with existing credentials
  - Password reset via email
  - Secure session management with Supabase Auth

- **📋 Task Management**
  - Create, edit, and delete digestive health reminders
  - Set custom task times and reminder offsets
  - Add notes and descriptions to tasks
  - Mark tasks as pending, upcoming, or done

- **⏰ Smart Reminder System**
  - Pop-up alerts when reminder time arrives
  - Audio notification + vibration (on mobile)
  - Snooze options (10m, 30m, 60m)
  - Multiple reminder carousel support

- **📊 Organized Dashboard**
  - Main task card showing current/next task
  - Three categorized lists: Pending, Upcoming, Done
  - Color-coded status indicators (red, yellow, green)
  - Real-time auto-updates across devices

- **🎨 Modern, Responsive Design**
  - Mobile-first responsive layout
  - Glass-morphism auth modal
  - Smooth animations and transitions
  - Accessible keyboard navigation (ARIA compliant)

- **⚡ Real-time Synchronization**
  - Live updates when tasks change
  - Automatic polling fallback if WebSocket unavailable
  - Cross-device synchronization

---

## 🚀 Quick Start

### Prerequisites

You'll need a **Supabase account** to use this app. If you don't have one:

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account
3. Create a new project

### Installation

1. **Download the Files**
   - Download all four files: `index.html`, `styles.css`, `app.js`, and `README.md`
   - Place them in the same folder

2. **Set Up Supabase Database**
   
   Go to your Supabase project SQL Editor and run this schema:

   ```sql
   -- Enable UUID extension
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

   -- Create profiles table
   CREATE TABLE profiles (
       id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
       name TEXT NOT NULL,
       email TEXT NOT NULL,
       created_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- Create tasks table
   CREATE TABLE tasks (
       id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
       user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       title TEXT NOT NULL,
       notes TEXT,
       task_time TIMESTAMPTZ NOT NULL,
       reminder_time TIMESTAMPTZ NOT NULL,
       status TEXT NOT NULL DEFAULT 'pending',
       created_at TIMESTAMPTZ DEFAULT NOW(),
       updated_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- Create indexes for better query performance
   CREATE INDEX idx_tasks_user_id ON tasks(user_id);
   CREATE INDEX idx_tasks_task_time ON tasks(task_time);
   CREATE INDEX idx_tasks_status ON tasks(status);

   -- Enable Row Level Security (RLS)
   ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
   ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

   -- RLS Policies for profiles table
   CREATE POLICY "Users can view their own profile"
       ON profiles FOR SELECT
       USING (auth.uid() = id);

   CREATE POLICY "Users can insert their own profile"
       ON profiles FOR INSERT
       WITH CHECK (auth.uid() = id);

   CREATE POLICY "Users can update their own profile"
       ON profiles FOR UPDATE
       USING (auth.uid() = id);

   -- RLS Policies for tasks table
   CREATE POLICY "Users can view their own tasks"
       ON tasks FOR SELECT
       USING (auth.uid() = user_id);

   CREATE POLICY "Users can insert their own tasks"
       ON tasks FOR INSERT
       WITH CHECK (auth.uid() = user_id);

   CREATE POLICY "Users can update their own tasks"
       ON tasks FOR UPDATE
       USING (auth.uid() = user_id);

   CREATE POLICY "Users can delete their own tasks"
       ON tasks FOR DELETE
       USING (auth.uid() = user_id);

   -- Enable Realtime for tasks table
   ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
   ```

3. **Configure Supabase Credentials**

   Open `app.js` and replace the placeholder values at the top:

   ```javascript
   const SUPABASE_CONFIG = {
       url: 'YOUR_SUPABASE_URL_HERE',        // e.g., 'https://xxxxx.supabase.co'
       anonKey: 'YOUR_SUPABASE_ANON_KEY_HERE'  // Your anon/public key
   };
   ```

   To find your credentials:
   - Go to your Supabase project dashboard
   - Click on **Settings** (gear icon) → **API**
   - Copy the **Project URL** and **anon public** key

4. **Run the App**

   Simply open `index.html` in your web browser:
   - Double-click `index.html`, or
   - Right-click → Open with → Your browser, or
   - Drag the file into your browser window

   **No build tools, no npm install, no server required!** ✨

---

## 👤 Demo Account

For testing purposes, use this demo account:

**Email:** `demo@digestive.app`  
**Password:** `Demo123456!`

> **Note:** You'll need to create this account first by signing up, or create your own test account.

---

## 📖 How to Use

### First Time Setup

1. **Sign Up**
   - Click the "Sign Up" tab
   - Enter your name, email, and password (min 6 characters)
   - Click "Sign Up"
   - You'll be automatically logged in

2. **Create Your First Task**
   - Click the **+** (floating button) at the bottom-right
   - Fill in:
     - **Task Title:** e.g., "Take Digestive Enzyme"
     - **Notes:** Optional details
     - **Task Date & Time:** When you want to do the task
     - **Remind me before:** How early you want the reminder (default 10 min)
     - **Status:** Pending, Upcoming, or Done
   - Click "Save Task"

3. **Manage Tasks**
   - **Main Task Card:** Shows your current or next task
   - **Task Lists:** View all tasks organized by status
   - **Click a task** to mark it done (toggles status)
   - **Edit icon** to modify task details

### Daily Use

- **Get Reminders:** When reminder time arrives, you'll see a popup with:
  - Audio notification
  - Vibration (mobile only)
  - Options to: Mark Done, Snooze, or Dismiss

- **Snooze Tasks:** Delay by 10, 30, or 60 minutes

- **Track Progress:** Watch tasks move from Pending → Done

- **Real-time Sync:** Changes appear instantly across all your devices

---

## 🗂️ Database Schema

### `profiles` Table

| Column      | Type         | Notes                                    |
|-------------|--------------|------------------------------------------|
| id          | UUID (PK)    | Same as Supabase Auth user id            |
| name        | TEXT         | User's full name (required)              |
| email       | TEXT         | User's email (required)                  |
| created_at  | TIMESTAMPTZ  | Auto-set to current time                 |

### `tasks` Table

| Column         | Type         | Notes                                    |
|----------------|--------------|------------------------------------------|
| id             | UUID (PK)    | Auto-generated UUID                      |
| user_id        | UUID (FK)    | References profiles(id)                  |
| title          | TEXT         | Task name (required)                     |
| notes          | TEXT         | Optional description                     |
| task_time      | TIMESTAMPTZ  | When task should occur (required)        |
| reminder_time  | TIMESTAMPTZ  | When reminder popup appears (required)   |
| status         | TEXT         | 'pending', 'upcoming', or 'done'         |
| created_at     | TIMESTAMPTZ  | Auto-set to current time                 |
| updated_at     | TIMESTAMPTZ  | Auto-updated on changes                  |

---

## 🔒 Security Features

- **Row Level Security (RLS):** Users can only access their own data
- **Secure Authentication:** Handled by Supabase Auth
- **Password Hashing:** Automatic via Supabase
- **Email Verification:** Optional (enable in Supabase settings)
- **HTTPS Required:** Use with Supabase hosted URLs

---

## 🛠️ Technical Details

### Tech Stack

- **Frontend:** Vanilla JavaScript (ES6+), HTML5, CSS3
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Hosting:** Static hosting (GitHub Pages, Netlify, Vercel, etc.)

### Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

### Features Used

- **Supabase Auth:** Sign up, login, logout, password reset
- **Supabase Database:** PostgreSQL queries with RLS
- **Supabase Realtime:** Live updates via WebSocket
- **Web Audio API:** Notification sounds
- **Vibration API:** Mobile haptic feedback
- **localStorage:** Reminder cooldown tracking

---

## 🐛 Troubleshooting

### "Couldn't connect to Supabase"
- Verify your `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `app.js`
- Check your internet connection
- Ensure Supabase project is active (not paused)

### Tasks not appearing
- Check browser console for errors (F12 → Console)
- Verify RLS policies are enabled correctly
- Try logging out and back in

### Reminders not triggering
- Check browser permissions for notifications
- Ensure app tab is open (background tabs may be throttled)
- Verify `reminder_time` is set correctly in database

### Realtime not working
- App automatically falls back to 30-second polling
- Check Supabase Realtime is enabled for `tasks` table
- Verify `ALTER PUBLICATION` command was run

---

## 🎨 Customization

### Colors

Edit CSS variables in `styles.css`:

```css
:root {
    --status-pending: #f56565;    /* Red for overdue */
    --status-upcoming: #ecc94b;   /* Yellow for upcoming */
    --status-done: #48bb78;       /* Green for completed */
    --accent-teal: #38b2ac;       /* Primary accent */
    --accent-indigo: #667eea;     /* Secondary accent */
}
```

### Reminder Check Interval

Edit in `app.js` (line ~725):

```javascript
// Check every 30 seconds (adjust as needed)
reminderCheckInterval = setInterval(checkReminders, 30000);
```

### Default Reminder Offset

Edit in `index.html` (line ~153):

```html
<option value="10" selected>10 minutes before</option>
```

---

## 📱 Deployment

### GitHub Pages

1. Create a new repository
2. Upload all files
3. Go to Settings → Pages
4. Select main branch → Save
5. Access at `https://yourusername.github.io/repo-name`

### Netlify

1. Drag & drop your folder to [netlify.com/drop](https://app.netlify.com/drop)
2. Your site is live instantly!

### Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in your folder
3. Follow prompts

---

## 🧪 Development Mode

To test with demo data:

1. Uncomment line in `app.js` (line ~668):
   ```javascript
   document.getElementById('devModeBtn').classList.remove('hidden');
   ```

2. A "🛠️ Dev" button will appear bottom-left

3. Click it to insert 3 demo tasks:
   - 1 pending (1 hour ago)
   - 1 upcoming (1 hour from now)
   - 1 done (2 hours ago)

---

## 📄 License

This project is provided as-is for personal and educational use. Feel free to modify and customize for your needs.

---

## 👨‍💻 Credits

**Created by Shivang**

Built with:
- [Supabase](https://supabase.com) - Backend & Auth
- [Inter Font](https://fonts.google.com/specimen/Inter) - Typography
- Love for digestive health 🌿

---

## 🤝 Support

If you encounter issues:

1. Check this README's Troubleshooting section
2. Review browser console for errors (F12)
3. Verify Supabase configuration
4. Check Supabase project logs

---

## 🎯 Future Enhancements

Possible features for future versions:

- [ ] Recurring tasks (daily, weekly, monthly)
- [ ] Task categories/tags
- [ ] Export data to CSV
- [ ] Dark mode toggle
- [ ] Push notifications (via Service Worker)
- [ ] Task templates
- [ ] Statistics and insights
- [ ] Multi-language support

---

**Enjoy managing your digestive health routine! 🌿✨**

*Remember: This app is for reminder purposes only. Always consult healthcare professionals for medical advice.*
