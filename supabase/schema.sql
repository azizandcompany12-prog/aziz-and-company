-- AZ & Co. Supabase Database Schema & Security Policies
-- Paste this whole script into Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Orders table (min Rs 2,000 online order & free Rs 0 delivery enforced by DB)
create table if not exists public.orders (
  id text primary key,
  created_at timestamptz not null default now(),
  items jsonb not null,
  subtotal integer not null check (subtotal >= 2000),
  delivery_fee integer not null default 0 check (delivery_fee = 0),
  grand_total integer not null check (grand_total >= 2000),
  delivery_mode text not null check (delivery_mode in ('delivery', 'pickup')),
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  area_label text,
  pincode text,
  delivery_slot text not null,
  payment_method text not null check (payment_method in ('cod', 'upi', 'credit')),
  order_notes text,
  status text not null default 'Confirmed'
    check (status in ('Confirmed', 'Packing at Godown', 'Out for Delivery', 'Delivered')),
  estimated_delivery text not null
);

-- 2. Wedding / Function Quotes table
create table if not exists public.quotes (
  id text primary key,
  created_at timestamptz not null default now(),
  full_name text not null,
  phone_number text not null,
  event_date text,
  guest_count integer not null default 100 check (guest_count > 0),
  menu_type text not null,
  delivery_location text,
  custom_grocery_list text not null,
  urgent_dispatch boolean not null default false,
  status text not null default 'Received'
    check (status in ('Received', 'Approved', 'Dispatched')),
  estimated_cost integer not null default 0,
  attached_list_photo text,
  source text default 'manual'
);

-- 3. Catalog price & stock overrides (layered cleanly over base catalog)
create table if not exists public.catalog_overrides (
  product_id text primary key,
  patch jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 4. Owner-added custom items
create table if not exists public.custom_products (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Public store settings (notice banner & pause toggles - no passwords/PINs stored)
create table if not exists public.store_settings (
  id integer primary key check (id = 1),
  notice_banner text not null default '',
  same_day_paused boolean not null default false,
  online_ordering_paused boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, notice_banner, same_day_paused, online_ordering_paused)
values (1, '', false, false)
on conflict (id) do nothing;

-- Helper: checks whether the logged-in user is the AZ & Co. store owner
create or replace function public.is_az_owner()
returns boolean
language sql
stable
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'azizandcompany12@gmail.com';
$$;

-- Enable Row Level Security (RLS) on every table
alter table public.orders enable row level security;
alter table public.quotes enable row level security;
alter table public.catalog_overrides enable row level security;
alter table public.custom_products enable row level security;
alter table public.store_settings enable row level security;

-- Orders policies: customers can submit valid orders; ONLY owner can read/update/delete
drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= 2000
    and grand_total >= 2000
    and delivery_fee = 0
  );

drop policy if exists "Owner manages orders" on public.orders;
create policy "Owner manages orders"
  on public.orders for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

-- Quotes policies: customers can submit quotes; ONLY owner can read/update/delete
drop policy if exists "Public can submit quotes" on public.quotes;
create policy "Public can submit quotes"
  on public.quotes for insert
  to anon, authenticated
  with check (status = 'Received');

drop policy if exists "Owner manages quotes" on public.quotes;
create policy "Owner manages quotes"
  on public.quotes for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

-- Catalog overrides: everyone can read; ONLY owner can edit
drop policy if exists "Public reads catalog overrides" on public.catalog_overrides;
create policy "Public reads catalog overrides"
  on public.catalog_overrides for select
  to anon, authenticated
  using (true);

drop policy if exists "Owner writes catalog overrides" on public.catalog_overrides;
create policy "Owner writes catalog overrides"
  on public.catalog_overrides for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

-- Custom products: everyone can read; ONLY owner can edit
drop policy if exists "Public reads custom products" on public.custom_products;
create policy "Public reads custom products"
  on public.custom_products for select
  to anon, authenticated
  using (true);

drop policy if exists "Owner writes custom products" on public.custom_products;
create policy "Owner writes custom products"
  on public.custom_products for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

-- Store settings: everyone can read; ONLY owner can edit
drop policy if exists "Public reads store settings" on public.store_settings;
create policy "Public reads store settings"
  on public.store_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Owner writes store settings" on public.store_settings;
create policy "Owner writes store settings"
  on public.store_settings for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

-- Enable Realtime updates for live order/quote notifications inside Owner Dashboard
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'quotes'
  ) then
    alter publication supabase_realtime add table public.quotes;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_settings'
  ) then
    alter publication supabase_realtime add table public.store_settings;
  end if;
end $$;

-- 6. GST & Discount billing columns (safe to re-run on existing databases)
alter table public.orders add column if not exists gst_enabled boolean not null default true;
alter table public.orders add column if not exists gst_amount integer not null default 0;
alter table public.orders add column if not exists gst_breakdown jsonb;
alter table public.orders add column if not exists discount_type text not null default 'none'
  check (discount_type in ('none', 'percent', 'flat'));
alter table public.orders add column if not exists discount_value numeric not null default 0;
alter table public.orders add column if not exists discount_amount integer not null default 0;
alter table public.orders add column if not exists discount_label text;

-- Relax grand_total check so valid Rs 2,000+ subtotal orders with discounts save cleanly
alter table public.orders drop constraint if exists orders_subtotal_check;
alter table public.orders add constraint orders_subtotal_check check (subtotal >= 2000);
alter table public.orders drop constraint if exists orders_grand_total_check;
alter table public.orders add constraint orders_grand_total_check check (grand_total >= 0);

drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= 2000
    and grand_total >= 0
    and delivery_fee = 0
  );

alter table public.store_settings add column if not exists gst_enabled boolean not null default true;
alter table public.store_settings add column if not exists default_gst_rate numeric not null default 5;
alter table public.store_settings add column if not exists discount_type text not null default 'none'
  check (discount_type in ('none', 'percent', 'flat'));
alter table public.store_settings add column if not exists discount_value numeric not null default 0;

-- 7. Customer Accounts, Profiles & Cross-Device Order History (safe to re-run)
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.quotes add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists quotes_user_id_idx on public.quotes (user_id);

-- Customer profile & saved wishlist table (strictly private to each signed-in user)
create table if not exists public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text not null default '',
  address text not null default '',
  delivery_location text not null default '',
  wishlist jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

drop policy if exists "Users manage own profile" on public.customer_profiles;
create policy "Users manage own profile"
  on public.customer_profiles for all
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Update orders policies: guests submit with user_id = null; signed-in customers submit & read only their own rows
drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= 2000
    and grand_total >= 0
    and delivery_fee = 0
    and length(trim(coalesce(customer_name, ''))) between 1 and 120
    and length(trim(coalesce(customer_phone, ''))) between 6 and 30
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

-- Update quotes policies: guests submit with user_id = null; signed-in customers submit & read only their own rows
drop policy if exists "Public can submit quotes" on public.quotes;
create policy "Public can submit quotes"
  on public.quotes for insert
  to anon, authenticated
  with check (
    status = 'Received'
    and length(trim(coalesce(full_name, ''))) between 1 and 120
    and length(trim(coalesce(phone_number, ''))) between 6 and 30
    and length(coalesce(attached_list_photo, '')) <= 1500000
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "Customers read own quotes" on public.quotes;
create policy "Customers read own quotes"
  on public.quotes for select
  to authenticated
  using (user_id = auth.uid());

-- 8. 15-Minute Customer Order Cancellation (server-enforced via RPC, safe to re-run)
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('Confirmed', 'Packing at Godown', 'Out for Delivery', 'Delivered', 'Cancelled'));

alter table public.orders add column if not exists cancelled_at timestamptz;
alter table public.orders add column if not exists cancelled_by text
  check (cancelled_by is null or cancelled_by in ('customer', 'owner'));

-- Allows signed-in owners OR matching-phone guests to cancel ONLY within 15 min while status = 'Confirmed'
create or replace function public.cancel_customer_order(
  p_order_id text,
  p_order_phone text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_uid uuid := auth.uid();
  v_clean_input text := right(regexp_replace(coalesce(p_order_phone, ''), '\D', '', 'g'), 10);
  v_clean_saved text;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  -- Authorization: owner account, matching signed-in user_id, OR matching exact 10-digit phone + order ID
  v_clean_saved := right(regexp_replace(coalesce(v_order.customer_phone, ''), '\D', '', 'g'), 10);
  if not (
    public.is_az_owner()
    or (v_order.user_id is not null and v_uid is not null and v_order.user_id = v_uid)
    or (length(v_clean_input) = 10 and length(v_clean_saved) = 10 and v_clean_input = v_clean_saved)
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  -- Must still be Confirmed (not packing / out for delivery / delivered / already cancelled)
  if v_order.status <> 'Confirmed' then
    return jsonb_build_object('ok', false, 'reason', 'started');
  end if;

  -- Enforce strict 15-minute window on the server clock
  if (now() - v_order.created_at) > interval '15 minutes' then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;

  update public.orders
  set status = 'Cancelled',
      cancelled_at = now(),
      cancelled_by = 'customer'
  where id = p_order_id;

  return jsonb_build_object('ok', true, 'cancelled_at', now());
end;
$$;

revoke all on function public.cancel_customer_order(text, text) from public;
grant execute on function public.cancel_customer_order(text, text) to anon, authenticated;

-- 9. Explicit least-privilege role grants (required on Supabase projects where default grants are off)
-- RLS policies above strictly enforce who can read/write each row.
grant usage on schema public to anon, authenticated;
grant execute on function public.is_az_owner() to anon, authenticated;

-- Public catalog & store settings: everyone can read; only owner passes RLS to write
revoke all on table public.catalog_overrides from anon, authenticated;
grant select on table public.catalog_overrides to anon;
grant select, insert, update, delete on table public.catalog_overrides to authenticated;

revoke all on table public.custom_products from anon, authenticated;
grant select on table public.custom_products to anon;
grant select, insert, update, delete on table public.custom_products to authenticated;

revoke all on table public.store_settings from anon, authenticated;
grant select on table public.store_settings to anon;
grant select, insert, update, delete on table public.store_settings to authenticated;

-- Orders: guests can INSERT only (cannot read/edit); signed-in users & owner are filtered by RLS
revoke all on table public.orders from anon, authenticated;
grant insert on table public.orders to anon;
grant select, insert, update, delete on table public.orders to authenticated;

-- Quotes: guests can INSERT only (cannot read/edit); signed-in users & owner are filtered by RLS
revoke all on table public.quotes from anon, authenticated;
grant insert on table public.quotes to anon;
grant select, insert, update, delete on table public.quotes to authenticated;

-- Customer profiles: strictly signed-in users only (RLS restricts to id = auth.uid())
revoke all on table public.customer_profiles from anon, authenticated;
grant select, insert, update, delete on table public.customer_profiles to authenticated;

-- 10. Optional Razorpay Online Payment tracking columns (safe to re-run)
alter table public.orders add column if not exists payment_status text
  check (payment_status is null or payment_status in ('paid', 'pending', 'cod'));
alter table public.orders add column if not exists razorpay_order_id text;
alter table public.orders add column if not exists razorpay_payment_id text;

-- Tighten orders INSERT policy to validate Razorpay ID format when payment_status = 'paid'
drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= 2000
    and grand_total >= 0
    and delivery_fee = 0
    and length(trim(coalesce(customer_name, ''))) between 1 and 120
    and length(trim(coalesce(customer_phone, ''))) between 6 and 30
    and (user_id is null or user_id = auth.uid())
    and (
      payment_status is null
      or payment_status in ('cod', 'pending')
      or (
        payment_status = 'paid'
        and razorpay_payment_id ~ '^pay_[A-Za-z0-9]+$'
        and razorpay_order_id ~ '^order_[A-Za-z0-9]+$'
      )
    )
  );

-- 11. Owner Offer Popup Poster columns (safe to re-run)
alter table public.store_settings add column if not exists offer_popup_enabled boolean not null default false;
alter table public.store_settings add column if not exists offer_popup_image text not null default '';
alter table public.store_settings add column if not exists offer_popup_title text not null default '';
alter table public.store_settings add column if not exists offer_popup_link_page text not null default 'daily';
alter table public.store_settings add column if not exists offer_popup_updated_at text not null default '';

alter table public.store_settings drop constraint if exists store_settings_offer_popup_image_len_check;
alter table public.store_settings add constraint store_settings_offer_popup_image_len_check
  check (length(coalesce(offer_popup_image, '')) <= 1500000);

alter table public.store_settings drop constraint if exists store_settings_offer_popup_link_check;
alter table public.store_settings add constraint store_settings_offer_popup_link_check
  check (offer_popup_link_page in ('none', 'daily', 'functions', 'budget', 'quote'));

-- 12. Extra Security Hardening (safe to re-run on existing databases)
-- Verify owner email is confirmed inside auth.users (prevents unverified-email impersonation)
create or replace function public.is_az_owner()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and lower(coalesce(u.email, '')) = 'azizandcompany12@gmail.com'
  );
$$;

revoke all on function public.is_az_owner() from public;
grant execute on function public.is_az_owner() to anon, authenticated;

-- Tighten orders INSERT policy with payload size caps to prevent spam/storage bloat
drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= 2000
    and grand_total >= 0
    and delivery_fee = 0
    and octet_length(coalesce(items::text, '')) <= 50000
    and length(trim(coalesce(customer_name, ''))) between 1 and 120
    and length(trim(coalesce(customer_phone, ''))) between 6 and 30
    and length(coalesce(customer_address, '')) <= 500
    and length(coalesce(area_label, '')) <= 120
    and length(coalesce(pincode, '')) <= 12
    and length(coalesce(order_notes, '')) <= 1000
    and (user_id is null or user_id = auth.uid())
    and (
      payment_status is null
      or payment_status in ('cod', 'pending')
      or (
        payment_status = 'paid'
        and razorpay_payment_id ~ '^pay_[A-Za-z0-9]+$'
        and razorpay_order_id ~ '^order_[A-Za-z0-9]+$'
      )
    )
  );

-- Tighten quotes INSERT policy with payload caps and strict raster data-URI image check
drop policy if exists "Public can submit quotes" on public.quotes;
create policy "Public can submit quotes"
  on public.quotes for insert
  to anon, authenticated
  with check (
    status = 'Received'
    and length(trim(coalesce(full_name, ''))) between 1 and 120
    and length(trim(coalesce(phone_number, ''))) between 6 and 30
    and length(coalesce(menu_type, '')) <= 120
    and length(coalesce(delivery_location, '')) <= 200
    and length(coalesce(custom_grocery_list, '')) <= 8000
    and length(coalesce(attached_list_photo, '')) <= 1500000
    and (
      attached_list_photo is null
      or attached_list_photo = ''
      or attached_list_photo ~* '^data:image/(jpeg|jpg|png|webp);base64,'
    )
    and (user_id is null or user_id = auth.uid())
  );

-- Safe numeric range checks for store_settings
alter table public.store_settings drop constraint if exists store_settings_gst_rate_range_check;
alter table public.store_settings add constraint store_settings_gst_rate_range_check
  check (default_gst_rate >= 0 and default_gst_rate <= 28);

alter table public.store_settings drop constraint if exists store_settings_discount_nonneg_check;
alter table public.store_settings add constraint store_settings_discount_nonneg_check
  check (discount_value >= 0);

-- 13. Owner Homepage Reel Videos (up to 3 videos — safe to re-run)
alter table public.store_settings add column if not exists reel_videos jsonb not null default '[]'::jsonb;

alter table public.store_settings drop constraint if exists store_settings_reel_videos_len_check;
alter table public.store_settings add constraint store_settings_reel_videos_len_check
  check (jsonb_typeof(reel_videos) = 'array' and jsonb_array_length(reel_videos) <= 3);

-- Public storage bucket for owner-uploaded reel videos (max 50 MB each)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-reels',
  'store-reels',
  true,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads store reels" on storage.objects;
create policy "Public reads store reels"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'store-reels');

drop policy if exists "Owner manages store reels" on storage.objects;
create policy "Owner manages store reels"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'store-reels' and public.is_az_owner())
  with check (bucket_id = 'store-reels' and public.is_az_owner());

-- 14. Order cancellation reason & updated RPC (safe to re-run)
alter table public.orders add column if not exists cancellation_reason text;

create or replace function public.cancel_customer_order(
  p_order_id text,
  p_order_phone text default '',
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_uid uuid := auth.uid();
  v_clean_input text := right(regexp_replace(coalesce(p_order_phone, ''), '\D', '', 'g'), 10);
  v_clean_saved text;
  v_reason text := left(trim(coalesce(p_reason, '')), 240);
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  v_clean_saved := right(regexp_replace(coalesce(v_order.customer_phone, ''), '\D', '', 'g'), 10);
  if not (
    public.is_az_owner()
    or (v_order.user_id is not null and v_uid is not null and v_order.user_id = v_uid)
    or (length(v_clean_input) = 10 and length(v_clean_saved) = 10 and v_clean_input = v_clean_saved)
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_order.status <> 'Confirmed' then
    return jsonb_build_object('ok', false, 'reason', 'started');
  end if;

  if (now() - v_order.created_at) > interval '15 minutes' then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;

  update public.orders
  set status = 'Cancelled',
      cancelled_at = now(),
      cancelled_by = 'customer',
      cancellation_reason = case when v_reason <> '' then v_reason else cancellation_reason end
  where id = p_order_id;

  return jsonb_build_object('ok', true, 'cancelled_at', now(), 'cancellation_reason', v_reason);
end;
$$;

revoke all on function public.cancel_customer_order(text, text, text) from public;
grant execute on function public.cancel_customer_order(text, text, text) to anon, authenticated;

-- 15. Public Customer Reviews table (everyone reads & submits valid reviews; owner moderates)
create table if not exists public.store_reviews (
  id text primary key,
  author_name text not null check (length(trim(author_name)) between 2 and 60),
  area text check (area is null or length(area) <= 60),
  rating integer not null check (rating between 1 and 5),
  order_type text not null default 'Daily Kirana'
    check (order_type in ('Daily Kirana', 'Dry Fruits', 'Function & Event Supply', 'Wholesale Order')),
  comment text not null check (length(trim(comment)) between 8 and 600),
  created_at timestamptz not null default now()
);

alter table public.store_reviews enable row level security;

drop policy if exists "Public reads store reviews" on public.store_reviews;
create policy "Public reads store reviews"
  on public.store_reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "Public submits store reviews" on public.store_reviews;
create policy "Public submits store reviews"
  on public.store_reviews for insert
  to anon, authenticated
  with check (
    length(trim(author_name)) between 2 and 60
    and rating between 1 and 5
    and length(trim(comment)) between 8 and 600
    and length(coalesce(area, '')) <= 60
  );

drop policy if exists "Owner manages store reviews" on public.store_reviews;
create policy "Owner manages store reviews"
  on public.store_reviews for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

revoke all on table public.store_reviews from anon, authenticated;
grant select, insert on table public.store_reviews to anon;
grant select, insert, update, delete on table public.store_reviews to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_reviews'
  ) then
    alter publication supabase_realtime add table public.store_reviews;
  end if;
end $$;

-- 16. Delivery Map Pin & Owner-Editable Delivery Rules (safe to re-run)
alter table public.orders add column if not exists delivery_lat double precision;
alter table public.orders add column if not exists delivery_lng double precision;
alter table public.orders add column if not exists delivery_distance_km numeric;
alter table public.orders add column if not exists delivery_map_url text;

alter table public.store_settings add column if not exists min_online_order integer not null default 2000;
alter table public.store_settings add column if not exists delivery_radius_km numeric not null default 5;
alter table public.store_settings add column if not exists shop_lat double precision;
alter table public.store_settings add column if not exists shop_lng double precision;
alter table public.store_settings add column if not exists reviews_display_count integer not null default 3;

alter table public.store_settings drop constraint if exists store_settings_reviews_display_count_check;
alter table public.store_settings add constraint store_settings_reviews_display_count_check
  check (reviews_display_count >= 1 and reviews_display_count <= 50);

alter table public.store_settings drop constraint if exists store_settings_min_online_order_check;
alter table public.store_settings add constraint store_settings_min_online_order_check
  check (min_online_order >= 0 and min_online_order <= 1000000);

alter table public.store_settings drop constraint if exists store_settings_delivery_radius_check;
alter table public.store_settings add constraint store_settings_delivery_radius_check
  check (delivery_radius_km >= 0.5 and delivery_radius_km <= 50);

-- Helper so RLS reads the owner-configured minimum order cleanly
create or replace function public.get_min_online_order()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select min_online_order from public.store_settings where id = 1), 2000);
$$;

revoke all on function public.get_min_online_order() from public;
grant execute on function public.get_min_online_order() to anon, authenticated;

-- Allow subtotal check constraint to follow owner-editable min_online_order via RLS
alter table public.orders drop constraint if exists orders_subtotal_check;
alter table public.orders add constraint orders_subtotal_check check (subtotal >= 0);

drop policy if exists "Public can place orders" on public.orders;
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'Confirmed'
    and subtotal >= public.get_min_online_order()
    and grand_total >= 0
    and delivery_fee = 0
    and octet_length(coalesce(items::text, '')) <= 50000
    and length(trim(coalesce(customer_name, ''))) between 1 and 120
    and length(trim(coalesce(customer_phone, ''))) between 6 and 30
    and length(coalesce(customer_address, '')) <= 500
    and length(coalesce(area_label, '')) <= 120
    and length(coalesce(pincode, '')) <= 12
    and length(coalesce(order_notes, '')) <= 1000
    and (
      delivery_map_url is null
      or delivery_map_url = ''
      or delivery_map_url ~* '^https://www\.google\.com/maps(\?q=|/)'
    )
    and (user_id is null or user_id = auth.uid())
    and (
      payment_status is null
      or payment_status in ('cod', 'pending')
      or (
        payment_status = 'paid'
        and razorpay_payment_id ~ '^pay_[A-Za-z0-9]+$'
        and razorpay_order_id ~ '^order_[A-Za-z0-9]+$'
      )
    )
  );

-- 17. Owner Background Web Push Subscriptions (safe to re-run)
-- Stores Chrome/browser push endpoints for the owner so alerts fire even when the site is closed.
create table if not exists public.owner_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text unique not null check (length(endpoint) between 20 and 2000 and endpoint ~* '^https://'),
  p256dh text not null check (length(p256dh) between 20 and 256),
  auth text not null check (length(auth) between 8 and 128),
  user_agent text check (user_agent is null or length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

alter table public.owner_push_subscriptions enable row level security;

drop policy if exists "Owner manages push subscriptions" on public.owner_push_subscriptions;
create policy "Owner manages push subscriptions"
  on public.owner_push_subscriptions for all
  to authenticated
  using (public.is_az_owner())
  with check (public.is_az_owner());

revoke all on table public.owner_push_subscriptions from anon, authenticated;
grant all on table public.owner_push_subscriptions to service_role;
grant select, insert, update, delete on table public.owner_push_subscriptions to authenticated;

-- Enable live cross-device sync for product photos, prices & custom items
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'catalog_overrides'
  ) then
    alter publication supabase_realtime add table public.catalog_overrides;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'custom_products'
  ) then
    alter publication supabase_realtime add table public.custom_products;
  end if;
exception when others then
  null;
end $$;

-- 18. Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
