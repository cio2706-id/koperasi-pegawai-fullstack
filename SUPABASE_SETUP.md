# Supabase Setup Guide for Koperasi Pegawai

This guide will help you set up Supabase for the Koperasi Pegawai application.

## Prerequisites

- A Supabase account (https://supabase.com)
- Node.js 18+ installed
- Supabase CLI (optional but recommended)

## Setup Steps

### 1. Create a New Supabase Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - **Project Name**: `koperasi-pegawai`
   - **Database Password**: Generate a strong password
   - **Region**: Choose the closest region to your users
5. Click "Create new project"

### 2. Get Project Configuration

Once your project is created, navigate to **Settings > API** and copy:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

### 3. Set Up Environment Variables

Create a `.env.local` file in your project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Accurate.id API Configuration
ACCURATE_CLIENT_ID=your_accurate_client_id
ACCURATE_CLIENT_SECRET=your_accurate_client_secret
ACCURATE_DATABASE_ID=your_accurate_database_id

# Bank Configuration
BANK_MANDIRI_ACCOUNT_NUMBER=123456789
```

### 4. Run Database Schema

#### Option A: Using Supabase Dashboard (Recommended)

1. Navigate to **SQL Editor** in your Supabase dashboard
2. Create a new query
3. Copy the contents from `supabase/schema.sql`
4. Click "Run" to execute the schema

#### Option B: Using Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref your-project-id

# Run migrations
supabase db push
```

### 5. Run RLS Policies

After the schema is created, run the Row Level Security policies:

1. In the **SQL Editor**, create a new query
2. Copy the contents from `supabase/rls_policies.sql`
3. Click "Run" to execute the policies

### 6. Configure Authentication

1. Navigate to **Authentication > Settings**
2. Update the following settings:
   - **Site URL**: `http://localhost:3000` (development) or your production URL
   - **Redirect URLs**: Add `http://localhost:3000/auth/callback`
   - **Email confirmation**: Enable for production
   - **Phone confirmation**: Optional

### 7. Create Initial Admin User

Run this SQL query to create the first admin user:

```sql
-- Insert admin profile (after user signs up)
UPDATE profiles
SET role = 'CHAIR'
WHERE email = 'admin@koperasi.com';
```

### 8. Configure Storage (Optional)

For file uploads (loan documents, etc.):

1. Navigate to **Storage**
2. Create a new bucket named `documents`
3. Set up access policies if needed

### 9. Test the Setup

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Test user registration and login
3. Verify database tables are created correctly
4. Check RLS policies are working

## Database Schema Overview

### Tables Created:

1. **profiles** - User profiles with roles and employee data
2. **payment_requests** - Payment request tracking and approval
3. **loan_applications** - Loan applications with multi-level approval
4. **savings_records** - Monthly savings data uploads
5. **accurate_sync_logs** - API sync logging with Accurate.id

### User Roles:

- **MEMBER** - Regular cooperative members
- **STAFF** - Can approve initial requests
- **MANAGER** - Can approve staff-level requests
- **TREASURER** - Can approve manager-level requests
- **CHAIR** - Final approval and admin functions

### RLS Policies:

- Users can only see their own data
- Staff and above can view all data
- Multi-level approval workflow enforced at database level
- Public users can create payment requests and track by number

## Troubleshooting

### Common Issues:

1. **Connection Errors**: Verify your environment variables are correct
2. **Permission Denied**: Check RLS policies are properly applied
3. **Auth Callbacks**: Ensure redirect URLs are configured correctly
4. **Schema Errors**: Make sure all SQL was executed successfully

### Useful Queries:

```sql
-- Check all users and their roles
SELECT id, email, role, full_name FROM profiles;

-- Check pending payment requests
SELECT * FROM payment_requests WHERE status = 'PENDING';

-- Check loan applications by status
SELECT status, COUNT(*) FROM loan_applications GROUP BY status;

-- Verify RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
```

## Production Considerations

1. **Security**:
   - Enable email confirmation
   - Use strong passwords
   - Regularly rotate service role keys
   - Monitor access logs

2. **Performance**:
   - Add database indexes for frequently queried columns
   - Consider read replicas for heavy read operations
   - Implement caching for Accurate.id API responses

3. **Backup**:
   - Enable daily backups in Supabase settings
   - Test backup restoration procedures
   - Keep local backups of critical data

## Next Steps

After completing this setup:

1. Continue with the next task: Build Accurate.id API Integration Service
2. Test user registration and role assignment
3. Set up your Accurate.id API credentials
4. Configure the loan approval workflow

For more information, refer to the [Supabase Documentation](https://supabase.com/docs).