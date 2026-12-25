-- Vložte do Supabase → SQL Editor a spusťte.
-- PŘED SPUŠTĚNÍM nahraďte E-MAIL-POŘADATELE e-mailem účtu, který jste založili v Authentication → Users.

create table public.scores (
  id smallint primary key check (id between 1 and 15),
  home smallint check (home between 0 and 99),
  away smallint check (away between 0 and 99),
  check ((home is null) = (away is null))
);
insert into public.scores (id) select generate_series(1, 15);

alter table public.scores enable row level security;

-- Číst smí každý. Měnit jen pořadatel, a to pouze dva sloupce se skóre.
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant update (home, away) on public.scores to authenticated;

create policy "skore cte kazdy" on public.scores for select to anon, authenticated using (true);
create policy "skore meni poradatel" on public.scores for update to authenticated
  using ((select auth.jwt() ->> 'email') = lower('E-MAIL-POŘADATELE'))
  with check ((select auth.jwt() ->> 'email') = lower('E-MAIL-POŘADATELE'));
