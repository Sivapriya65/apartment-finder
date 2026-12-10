# Supabase setup

This site is a static GitHub Pages app. It uses the Supabase publishable (or legacy anon) key in the browser, Supabase Auth for editor sign-in, and PostgreSQL row-level security for authorization. Never put a Supabase service-role/secret key in this repository or browser code.

## 1. Create the database

1. Create a Supabase project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor**, create a query, paste in [`supabase-setup.sql`](./supabase-setup.sql), and run it.
3. The script creates or completes the collections table (including any missing required columns), creates the editor table, enables RLS, allows public reads, restricts writes to approved editor accounts, enables Realtime, and seeds the six existing apartment collections with their original URLs. It is safe to run when `apartment_collections` already exists.

## 2. Create and approve editor accounts

1. In Supabase, open **Authentication → Users** and invite the editor by email. The editor must accept the invitation and complete account setup before signing in to the website.
2. In **SQL Editor**, approve that account by its email (replace the example address):

   ```sql
   insert into public.collection_editors (user_id)
   select id
   from auth.users
   where lower(email) = lower('editor@example.com')
   on conflict (user_id) do nothing;
   ```

3. Repeat for each editor. The table has no browser-side insert/update/delete permissions; only a project administrator can grant editor access through the Supabase dashboard.
4. To revoke access, remove that account's row:

   ```sql
   delete from public.collection_editors
   where user_id = (
     select id from auth.users where lower(email) = lower('editor@example.com')
   );
   ```

Unauthenticated visitors can read and search collections. Signing in without an approved `collection_editors` row does not grant write access. PostgreSQL RLS enforces this even if someone bypasses the website UI.

## 3. Configure Supabase Auth

1. Keep the **Email** provider enabled in **Authentication → Providers**.
2. In **Authentication → URL Configuration**, set the site URL to `https://sivapriya65.github.io/apartment-finder/` and add that URL to the allowed redirect URLs. This is needed when accepting editor invitations.
3. Use invited editor accounts. Public sign-up is not exposed by the app.

## 4. Set the browser-safe API settings

1. In **Project Settings → API** (or **API Keys**), copy the **Project URL** and the **publishable** key. The legacy `anon` key also works.
2. Replace the two placeholder values in [`supabase-config.js`](./supabase-config.js):

   ```js
   window.APARTMENT_FINDER_SUPABASE = {
     url: "https://YOUR_PROJECT_ID.supabase.co",
     anonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY",
   };
   ```

   The publishable/anon key is intended for browser use; RLS is the security boundary. Do not copy a `service_role` or secret key here.

## 5. Deploy the URL extraction function

The static website cannot fetch arbitrary property pages directly because of browser CORS restrictions. The **Extract** button calls a Supabase Edge Function that fetches public HTML on the server and reads apartment details from JSON-LD and page metadata. It does not use an AI service or invent missing fields. Pages that require a login, block automated access, omit listing data, or do not expose recognized metadata may not be extractable; users can still enter details manually. Extraction is limited to signed-in, approved editors.

From the repository root, install and authenticate the [Supabase CLI](https://supabase.com/docs/guides/cli), link the project, then deploy:

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_ID
supabase functions deploy extract-collection
```

The function uses the Supabase project URL and publishable/anon key provided by the Supabase Edge Functions runtime. It does not require a service-role key or other secret. Keep the existing browser publishable/anon key configured as described above; database row-level security remains responsible for collection writes.

## 6. Deploy on GitHub Pages

1. Commit and push the updated files to the repository's `main` branch.
2. The existing GitHub Pages deployment workflow builds and publishes the branch automatically. Check **Actions → pages build and deployment** for a successful run.
3. Open [the live site](https://sivapriya65.github.io/apartment-finder/), sign in with an approved editor account, and test add/edit/delete. Open the site in another browser to confirm shared changes and Realtime updates.

If the database schema has not been created yet or Supabase is temporarily unavailable, the app continues to show the six predefined collections in read-only mode and displays an error message. Collection records are stored in Supabase, not in browser localStorage.

Collections saved by the previous browser-only version are not imported automatically. They remain in that browser's storage; add any you still need while signed in as an approved editor.
