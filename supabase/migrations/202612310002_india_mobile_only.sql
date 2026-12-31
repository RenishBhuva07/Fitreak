-- Enforce India-only E.164 mobile numbers (+91 followed by 10 digits starting with 6-9), allowing null.
alter table public.profiles
  drop constraint if exists profiles_mobile_number_e164_check;

alter table public.profiles
  add constraint profiles_mobile_number_e164_check
  check (mobile_number is null or mobile_number ~ '^\+91[6-9][0-9]{9}$');
