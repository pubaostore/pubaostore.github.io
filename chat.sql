create table if not exists public.pubao_chat_rooms (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() unique references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.pubao_chat_messages (
 id bigint generated always as identity primary key,
 room_id uuid not null references public.pubao_chat_rooms(id) on delete cascade,
 sender_id uuid not null default auth.uid(),
 body text not null check (char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
alter table public.pubao_chat_rooms enable row level security;
alter table public.pubao_chat_messages enable row level security;
revoke all on public.pubao_chat_rooms, public.pubao_chat_messages from anon, authenticated;
grant select on public.pubao_chat_rooms, public.pubao_chat_messages to authenticated;
grant insert(owner_id) on public.pubao_chat_rooms to authenticated;
grant insert(room_id,body) on public.pubao_chat_messages to authenticated;
grant usage on sequence public.pubao_chat_messages_id_seq to authenticated;
create policy pubao_room_read on public.pubao_chat_rooms for select to authenticated using (owner_id=auth.uid() or public.is_admin());
create policy pubao_room_create on public.pubao_chat_rooms for insert to authenticated with check (owner_id=auth.uid());
create policy pubao_message_read on public.pubao_chat_messages for select to authenticated using (exists(select 1 from public.pubao_chat_rooms r where r.id=room_id));
create policy pubao_message_create on public.pubao_chat_messages for insert to authenticated with check (sender_id=auth.uid() and exists(select 1 from public.pubao_chat_rooms r where r.id=room_id));
