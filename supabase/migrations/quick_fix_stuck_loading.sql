-- QUICK FIX: Create/Update User Profile for Stuck Loading
-- This fixes the most common cause of stuck loading during login

-- Step 1: Find your user
SELECT 
    id,
    email,
    created_at,
    raw_user_meta_data
FROM auth.users
ORDER BY created_at DESC
LIMIT 5;

-- Step 2: Check if profile exists
SELECT 
    u.email,
    p.id as profile_id,
    p.full_name,
    p.role,
    p.is_active,
    CASE 
        WHEN p.id IS NULL THEN '❌ PROFILE MISSING - THIS IS THE PROBLEM'
        WHEN p.role != 'owner' THEN '⚠️ WRONG ROLE'
        WHEN NOT p.is_active THEN '⚠️ USER INACTIVE'
        ELSE '✅ LOOKS GOOD'
    END as status
FROM auth.users u
LEFT JOIN user_profiles p ON u.id = p.id
ORDER BY u.created_at DESC
LIMIT 5;

-- Step 3: FIX IT - Create/Update profile
-- ⚠️ REPLACE 'admin@tokoalatteknik.com' with your actual email!

DO $$
DECLARE
    user_id UUID;
    user_email TEXT := 'admin@tokoalatteknik.com'; -- 👈 CHANGE THIS!
BEGIN
    -- Get user ID
    SELECT id INTO user_id 
    FROM auth.users 
    WHERE email = user_email
    LIMIT 1;
    
    IF user_id IS NULL THEN
        RAISE EXCEPTION 'User with email % not found', user_email;
    END IF;
    
    -- Create or update profile
    INSERT INTO user_profiles (id, full_name, role, is_active)
    VALUES (user_id, 'Admin User', 'owner', true)
    ON CONFLICT (id) DO UPDATE
    SET 
        role = 'owner',
        is_active = true,
        updated_at = NOW();
    
    RAISE NOTICE '✅ Profile created/updated successfully for: %', user_email;
    RAISE NOTICE 'User ID: %', user_id;
END $$;

-- Step 4: Verify the fix
SELECT 
    u.email,
    p.full_name,
    p.role,
    p.is_active,
    '✅ Ready to login!' as status
FROM auth.users u
JOIN user_profiles p ON u.id = p.id
WHERE u.email = 'admin@tokoalatteknik.com' -- 👈 CHANGE THIS!
LIMIT 1;

-- If you see the result above with ✅, you're good!
-- Now logout, clear cache, and try logging in again.
