--wear again migration 005: wishlist
--kind uses the listing types: Sale = I want to buy, Exchange = I want to swap, Donation = I want it free.
--only a purchase wish can have a budget, so an exchange-only garment is never compared with a price.

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('Sale', 'Exchange', 'Donation')),
  category text check (category is null or category in ('Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Other')),
  size text check (size is null or size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  colour text check (
    colour is null or colour in (
      'Black', 'White', 'Grey', 'Navy', 'Blue', 'Green', 'Red',
      'Pink', 'Purple', 'Yellow', 'Orange', 'Brown', 'Beige'
    )
  ),
  area_id text references public.areas (id),
  keywords text not null default '' check (char_length(keywords) <= 60),
  max_price numeric check (max_price is null or max_price > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'Sale' or max_price is null),
  --a wish needs at least a category or some words to look for
  check (category is not null or char_length(trim(keywords)) > 0)
);

create index wishes_owner_id on public.wishes (owner_id);

alter table public.wishes enable row level security;

--wishes are private: budgets and plans stay with their owner
create policy "Users manage own wishes" on public.wishes
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

revoke all on public.wishes from anon;

--for mutual swaps the other side must see what you want in exchange, but never your purchase budgets.
--the view only shows swap wishes and no prices.
create view public.swap_wants as
  select id, owner_id, category, size, colour, area_id, keywords
  from public.wishes
  where kind = 'Exchange';

revoke all on public.swap_wants from anon;
grant select on public.swap_wants to authenticated;

alter publication supabase_realtime add table public.wishes;
