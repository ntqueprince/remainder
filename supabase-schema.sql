-- ============================================
-- DIGESTIVE REMINDERS - SUPABASE DATABASE SCHEMA
-- Run this script in your Supabase SQL Editor
-- ============================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: profiles
-- Stores user profile information
-- Linked to Supabase Auth users via id
-- ============================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add comment to table
COMMENT ON TABLE profiles IS 'User profile information linked to Supabase Auth';

-- ============================================
-- TABLE: tasks
-- Stores all digestive health reminder tasks
-- ============================================
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    notes TEXT,
    task_time TIMESTAMPTZ NOT NULL,
    reminder_time TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'upcoming', 'done')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add comment to table
COMMENT ON TABLE tasks IS 'Digestive health reminder tasks with timing and status';

-- Add comments to important columns
COMMENT ON COLUMN tasks.task_time IS 'When the task should occur (user local time stored as UTC)';
COMMENT ON COLUMN tasks.reminder_time IS 'When the reminder popup should appear';
COMMENT ON COLUMN tasks.status IS 'Task status: pending (overdue), upcoming (scheduled), or done (completed)';

-- ============================================
-- INDEXES for better query performance
-- ============================================

-- Index on user_id for fast task lookups by user
CREATE INDEX idx_tasks_user_id ON tasks(user_id);

-- Index on task_time for sorting and filtering by time
CREATE INDEX idx_tasks_task_time ON tasks(task_time);

-- Index on status for filtering by task status
CREATE INDEX idx_tasks_status ON tasks(status);

-- Composite index for common queries (user + time)
CREATE INDEX idx_tasks_user_time ON tasks(user_id, task_time);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- Ensures users can only access their own data
-- ============================================

-- Enable RLS on both tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS POLICIES: profiles table
-- ============================================

-- Allow users to view their own profile
CREATE POLICY "Users can view their own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Allow users to insert their own profile (signup)
CREATE POLICY "Users can insert their own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

-- Note: DELETE is handled by CASCADE from auth.users

-- ============================================
-- RLS POLICIES: tasks table
-- ============================================

-- Allow users to view only their own tasks
CREATE POLICY "Users can view their own tasks"
    ON tasks FOR SELECT
    USING (auth.uid() = user_id);

-- Allow users to insert tasks only for themselves
CREATE POLICY "Users can insert their own tasks"
    ON tasks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Allow users to update only their own tasks
CREATE POLICY "Users can update their own tasks"
    ON tasks FOR UPDATE
    USING (auth.uid() = user_id);

-- Allow users to delete only their own tasks
CREATE POLICY "Users can delete their own tasks"
    ON tasks FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================
-- REALTIME SUBSCRIPTION
-- Enable real-time updates for tasks table
-- ============================================

-- Add tasks table to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;

-- ============================================
-- TRIGGER: Auto-update updated_at timestamp
-- ============================================

-- Create function to update timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on tasks table
CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- Uncomment to insert sample tasks
-- ============================================

/*
-- First, you need to sign up a user in the app, then get their user_id
-- You can find user_id in Supabase Auth dashboard

-- Example: Insert sample tasks for testing
-- Replace 'YOUR_USER_ID_HERE' with actual user UUID

INSERT INTO tasks (user_id, title, notes, task_time, reminder_time, status) VALUES
(
    'YOUR_USER_ID_HERE',
    'Take Digestive Enzyme',
    'Take with breakfast for better nutrient absorption',
    NOW() + INTERVAL '2 hours',
    NOW() + INTERVAL '1 hour 50 minutes',
    'upcoming'
),
(
    'YOUR_USER_ID_HERE',
    'Probiotic Supplement',
    'Daily probiotic for gut health',
    NOW() + INTERVAL '4 hours',
    NOW() + INTERVAL '3 hours 50 minutes',
    'upcoming'
),
(
    'YOUR_USER_ID_HERE',
    'Drink Ginger Tea',
    'Helps with digestion after meals',
    NOW() - INTERVAL '1 hour',
    NOW() - INTERVAL '1 hour 10 minutes',
    'pending'
);
*/

-- ============================================
-- VERIFICATION QUERIES
-- Run these to verify setup is correct
-- ============================================

-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('profiles', 'tasks');

-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('profiles', 'tasks');

-- Check if policies exist
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('profiles', 'tasks');

-- Check if indexes exist
SELECT tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename = 'tasks';

-- ============================================
-- CLEANUP (Optional - only if you need to reset)
-- ============================================

/*
-- WARNING: This will delete all data!
-- Uncomment only if you need to start fresh

-- Drop triggers
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Remove from realtime
ALTER PUBLICATION supabase_realtime DROP TABLE IF EXISTS tasks;

-- Drop policies
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can insert their own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can update their own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can delete their own tasks" ON tasks;

-- Drop tables
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS profiles;
*/

-- ============================================
-- SETUP COMPLETE!
-- ============================================

-- Next steps:
-- 1. Copy your Supabase URL and anon key
-- 2. Paste them into app.js (SUPABASE_CONFIG)
-- 3. Open index.html in your browser
-- 4. Sign up and start creating tasks!

SELECT 'Database schema setup complete! ✅' AS status;
