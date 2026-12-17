-- "Limited Stock" label.
--
-- inventory.limited_stock: set in admin (Stock status on the store:
-- Available / Limited Stock / Sold Out). The product can still be bought;
-- the storefronts show a "Limited Stock" label instead of "In stock" /
-- "Ready to Ship". Sold Out (is_active = false) or no stock left always
-- wins over it. Default false, so nothing changes for existing products.

alter table public.inventory
  add column if not exists limited_stock boolean not null default false;
