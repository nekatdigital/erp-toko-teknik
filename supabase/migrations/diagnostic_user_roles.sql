-- DIAGNOSTIC: Check User Profile and Role
-- Run this in Supabase SQL Editor to see what's wrong

-- 1. Check if user exists in auth.users
SELECT 
    id,
    email,
    raw_user_meta_data->>'full_name' as metadata_name,
    raw_user_meta_data->>'role' as metadata_role,
    created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 5;

-- 2. Check if user profile exists
SELECT 
    id,
    full_name,
    role,
    is_active,
    created_at
FROM user_profiles
ORDER BY created_at DESC;

-- 3. Check if there's a mismatch
SELECT 
    u.id,
    u.email,
    u.raw_user_meta_data->>'role' as metadata_role,
    p.role as profile_role,
    p.is_active,
    CASE 
        WHEN p.id IS NULL THEN '❌ Profile Missing'
        WHEN p.role != 'owner' THEN '⚠️ Wrong Role'
        WHEN p.is_active = false THEN '⚠️ User Inactive'
        ELSE '✅ OK'
    END as status
FROM auth.users u
LEFT JOIN user_profiles p ON u.id = p.id
ORDER BY u.created_at DESC
LIMIT 5;
