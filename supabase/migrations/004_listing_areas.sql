--wear again migration 004: approximate areas and colours for listings
--a listing points to a public area (its pin sits at the area centre). older listings keep area_id empty:
--the app then tries the owner's profile location text and otherwise leaves the listing off the map.

alter table public.listings
  add column area_id text references public.areas (id),
  add column colour text check (
    colour is null or colour in (
      'Black', 'White', 'Grey', 'Navy', 'Blue', 'Green', 'Red',
      'Pink', 'Purple', 'Yellow', 'Orange', 'Brown', 'Beige'
    )
  );

create index listings_area_id on public.listings (area_id);

--the area and colour count as details too
create or replace function public.touch_listing_details()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.title, new.description, new.size, new.category, new.condition, new.type, new.price, new.photo_url, new.area_id, new.colour)
     is distinct from
     (old.title, old.description, old.size, old.category, old.condition, old.type, old.price, old.photo_url, old.area_id, old.colour) then
    new.details_updated_at := now();
  end if;
  return new;
end;
$$;

grant insert (area_id, colour) on public.listings to authenticated;
grant update (area_id, colour) on public.listings to authenticated;
