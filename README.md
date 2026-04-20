# CTD Compiler Pro — Sprint 1

## Overview
This is the complete Sprint 1 codebase for CTD Compiler Pro, including Infrastructure + RLS (M00), LLM Abstraction (M24), Authentication & Roles (M23), and Super Admin Dashboard (M00b).

## Project Structure
- `supabase/migrations/`: Database schema and RLS policies.
- `src/`: Frontend React application.
- `tests/`: Test suite for LLM providers.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Fill in your Supabase URL, anon key, and Gemini API key
   ```

3. **Run the SQL migration**
   Run the contents of `supabase/migrations/001_initial_schema.sql` in the Supabase Dashboard → SQL Editor.

4. **Setup Custom Access Token Hook**
   Run the contents of `supabase/migrations/002_custom_access_token_hook.sql` in the Supabase SQL Editor to inject `tenant_id` and `user_role` into JWT claims.

5. **Create Super Admin**
   Create your first user in Supabase Dashboard → Authentication, then update their role:
   ```sql
   UPDATE profiles SET role = 'super_admin' WHERE id = '<user-id>';
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

7. **Run tests**
   ```bash
   npm test
   ```
