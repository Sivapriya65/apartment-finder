create table if not exists public.apartment_collections (
  id uuid primary key default gen_random_uuid(),
  collection_name text not null,
  collection_url text not null
    constraint apartment_collections_collection_url_http_check
    check (collection_url ~* '^https?://'),
  apartment_name text not null,
  apartment_address text not null,
  owner_name text not null default '',
  owner_phone text not null default '',
  latitude double precision,
  longitude double precision,
  description text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint apartment_collections_coordinates_pair_check check (
    (latitude is null and longitude is null) or
    (
      latitude is not null and longitude is not null and
      latitude between -90 and 90 and
      longitude between -180 and 180
    )
  )
);

alter table public.apartment_collections
  add column if not exists collection_name text not null default '',
  add column if not exists collection_url text not null default '',
  add column if not exists apartment_name text not null default '',
  add column if not exists apartment_address text not null default '',
  add column if not exists owner_name text not null default '',
  add column if not exists owner_phone text not null default '',
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists description text not null default '',
  add column if not exists created_by uuid references auth.users (id) on delete set null,
  add column if not exists updated_by uuid references auth.users (id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.apartment_collections'::regclass
      and conname = 'apartment_collections_collection_url_http_check'
  ) then
    alter table public.apartment_collections
      add constraint apartment_collections_collection_url_http_check
      check (collection_url ~* '^https?://') not valid;
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.apartment_collections'::regclass
      and conname = 'apartment_collections_coordinates_pair_check'
  ) then
    alter table public.apartment_collections
      add constraint apartment_collections_coordinates_pair_check
      check (
        (latitude is null and longitude is null) or
        (
          latitude is not null and longitude is not null and
          latitude between -90 and 90 and
          longitude between -180 and 180
        )
      ) not valid;
  end if;
end;
$$;

create index if not exists apartment_collections_created_at_idx
  on public.apartment_collections (created_at desc);
create unique index if not exists apartment_collections_collection_url_key
  on public.apartment_collections (collection_url);

create table if not exists public.collection_editors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;

alter table public.apartment_collections enable row level security;
alter table public.collection_editors enable row level security;

revoke all on table public.apartment_collections from public, anon, authenticated;
grant select on table public.apartment_collections to anon, authenticated;
grant insert, update, delete on table public.apartment_collections to authenticated;

revoke all on table public.collection_editors from public, anon, authenticated;
grant select on table public.collection_editors to authenticated;

create or replace function public.is_apartment_collection_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.collection_editors as editors
    where editors.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_apartment_collection_editor() from public, anon, authenticated;
grant execute on function public.is_apartment_collection_editor() to authenticated;

drop policy if exists "Anyone can read apartment collections" on public.apartment_collections;
create policy "Anyone can read apartment collections"
  on public.apartment_collections
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Approved editors can add apartment collections" on public.apartment_collections;
create policy "Approved editors can add apartment collections"
  on public.apartment_collections
  for insert
  to authenticated
  with check (public.is_apartment_collection_editor());

drop policy if exists "Approved editors can update apartment collections" on public.apartment_collections;
create policy "Approved editors can update apartment collections"
  on public.apartment_collections
  for update
  to authenticated
  using (public.is_apartment_collection_editor())
  with check (public.is_apartment_collection_editor());

drop policy if exists "Approved editors can delete apartment collections" on public.apartment_collections;
create policy "Approved editors can delete apartment collections"
  on public.apartment_collections
  for delete
  to authenticated
  using (public.is_apartment_collection_editor());

drop policy if exists "Users can view their own editor access" on public.collection_editors;
create policy "Users can view their own editor access"
  on public.collection_editors
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_apartment_collection_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_apartment_collection_updated_at on public.apartment_collections;
create trigger set_apartment_collection_updated_at
  before update on public.apartment_collections
  for each row
  execute function public.set_apartment_collection_updated_at();

insert into public.apartment_collections (
  collection_name, collection_url, apartment_name, apartment_address,
  owner_name, owner_phone, latitude, longitude
)
values
  (
    '2 BHK / Bedroom Builder Floor for rent in Belathur KR Puram - 800 Sqft- 2nd floor (out of 4)',
    'https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-belathur-bangalore-east-800-sqft-r1-spid-E94137028',
    '2 BHK / Bedroom Builder Floor for rent in Belathur KR Puram - 800 Sqft- 2nd floor (out of 4)',
    'Belathur, KR Puram, Bangalore',
    'Naresh', '', 12.9989822, 77.7408733
  ),
  (
    '2 BHK / Bedroom Builder Floor for rent in Seegehalli Bangalore - 900 Sqft- 3rd floor (out of 3)',
    'https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-seegehalli-bangalore-east-900-sqft-r1-spid-Q94645100',
    '2 BHK / Bedroom Builder Floor for rent in Seegehalli Bangalore - 900 Sqft- 3rd floor (out of 3)',
    'Seegehalli, Bangalore',
    'Soma Sekhar', '', 13.0164845, 77.71748
  ),
  (
    '2 BHK / Bedroom Builder Floor for rent in Karnasree Layout KR Puram Bangalore - 900 Sqft- 1st floor (out of 3)',
    'https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-karnasree-layout-kr-puram-bangalore-east-900-sqft-r1-spid-J93072706',
    '2 BHK / Bedroom Builder Floor for rent in Karnasree Layout KR Puram Bangalore - 900 Sqft- 1st floor (out of 3)',
    'Karnasree Layout, KR Puram, Bangalore',
    'Yogaraj', '', 13.007516, 77.695935
  ),
  (
    '2 BHK / Bedroom Builder Floor for rent in MSP Independent House TC Palaya KR Puram - 900 Sqft- Basement floor (out of 3)',
    'https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-msp-independent-house-tc-palaya-bangalore-east-900-sqft-spid-W96191090',
    '2 BHK / Bedroom Builder Floor for rent in MSP Independent House TC Palaya KR Puram - 900 Sqft- Basement floor (out of 3)',
    'TC Palaya, KR Puram, Bangalore',
    'sethumadhavan', '', 13.0105743, 77.6932572
  ),
  (
    '2 BHK / Bedroom Apartment / Flat for rent in TC Palaya KR Puram - 1500 Sqft- 2nd floor (out of 5)',
    'https://www.99acres.com/2-bhk-bedroom-apartment-flat-for-rent-in-tc-palaya-bangalore-east-1500-sqft-r3-spid-E46750395',
    '2 BHK / Bedroom Apartment / Flat for rent in TC Palaya KR Puram - 1500 Sqft- 2nd floor (out of 5)',
    'TC Palaya, KR Puram, Bangalore',
    '', '', 13.0105743, 77.6932572
  ),
  (
    '2 BHK / Bedroom Builder Floor for rent in Anandapura Old Madras Road - 850 Sqft- 2nd floor (out of 3)',
    'https://www.99acres.com/2-bhk-bedroom-independent-builder-floor-for-rent-in-anandapura-bangalore-east-850-sqft-r2-spid-I40229443',
    '2 BHK / Bedroom Builder Floor for rent in Anandapura Old Madras Road - 850 Sqft- 2nd floor (out of 3)',
    'Anandapura, Old Madras Road, Bangalore',
    '', '', 13.0239276, 77.6923621
  )
on conflict (collection_url) do nothing;

do $$
begin
  if exists (
    select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'apartment_collections'
  ) then
    execute 'alter publication supabase_realtime add table public.apartment_collections';
  end if;
end;
$$;
