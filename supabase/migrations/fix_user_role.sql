-- FIX: Manually Create/Update User Profile to Owner
-- Replace 'your-user-id' with the actual UUID from the diagnostic query

-- Option 1: If profile exists but role is wrong, update it
UPDATE user_profiles
SET 
    role = 'owner',
    is_active = true
WHERE id = (
    SELECT id FROM auth.users 
    WHERE email = 'admin@tokoalatteknik.com' -- Change to your email
    LIMIT 1
);

-- Option 2: If profile doesn't exist, create it manually
INSERT INTO user_profiles (id, full_name, role, is_active)
SELECT 
    id,
    COALESCE(raw_user_meta_data->>'full_name', email) as full_name,
    'owner'::user_role,
    true
FROM auth.users
WHERE email = 'admin@tokoalatteknik.com' -- Change to your email
ON CONFLICT (id) DO UPDATE
SET 
    role = 'owner',
    is_active = true;

-- Verify the fix
SELECT 
    u.email,
    p.full_name,
    p.role,
    p.is_active
FROM auth.users u
JOIN user_profiles p ON u.id = p.id
WHERE u.email = 'admin@tokoalatteknik.com'; -- Change to your email
