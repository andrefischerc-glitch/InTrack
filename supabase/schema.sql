-- InTrack: tabelas e regras de segurança. Rode uma vez em Supabase > SQL Editor > New query > Run.

-- Perfil público de cada atleta (a senha e o e-mail ficam em auth.users, gerenciado pelo Supabase).
create table if not exists public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null,
  usuario    text not null check (usuario ~ '^[a-z0-9_.]{3,20}$'),
  esporte    text,
  nascimento date,
  criado_em  timestamptz not null default now()
);

-- Nome de usuário único, sem diferenciar maiúsculas de minúsculas.
create unique index if not exists perfis_usuario_unico on public.perfis (lower(usuario));

-- RLS: cada pessoa só enxerga e edita o próprio perfil.
alter table public.perfis enable row level security;

drop policy if exists "ver o proprio perfil" on public.perfis;
create policy "ver o proprio perfil" on public.perfis
  for select using (auth.uid() = id);

drop policy if exists "editar o proprio perfil" on public.perfis;
create policy "editar o proprio perfil" on public.perfis
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- O perfil nasce sozinho quando a conta é criada, com os dados enviados no cadastro.
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, usuario, esporte, nascimento)
  values (
    new.id,
    new.raw_user_meta_data ->> 'nome',
    lower(new.raw_user_meta_data ->> 'usuario'),
    new.raw_user_meta_data ->> 'esporte',
    nullif(new.raw_user_meta_data ->> 'nascimento', '')::date
  );
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Deixa o cadastro perguntar se um @usuario está livre, sem expor os perfis.
create or replace function public.usuario_disponivel(nome text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.perfis where lower(usuario) = lower(nome));
$$;
grant execute on function public.usuario_disponivel(text) to anon, authenticated;

-- ---------- Perfil editável (página de perfil) ----------
-- Campos que o atleta preenche em "Editar perfil". banner guarda o caminho da imagem no Storage (bucket "banners").
alter table public.perfis add column if not exists posicao text check (char_length(posicao) <= 40);
alter table public.perfis add column if not exists cidade  text check (char_length(cidade) <= 60);
alter table public.perfis add column if not exists bio     text check (char_length(bio) <= 160);
alter table public.perfis add column if not exists banner  text;

-- Bucket público de banners: qualquer um vê a imagem pelo link; até 5 MB, só JPG, PNG ou WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cada pessoa só envia, troca e apaga arquivos na pasta com o próprio id (banners/<id>/arquivo.jpg).
drop policy if exists "banners: ver os proprios" on storage.objects;
create policy "banners: ver os proprios" on storage.objects for select to authenticated
  using (bucket_id = 'banners' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "banners: enviar" on storage.objects;
create policy "banners: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'banners' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "banners: trocar" on storage.objects;
create policy "banners: trocar" on storage.objects for update to authenticated
  using (bucket_id = 'banners' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'banners' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "banners: apagar" on storage.objects;
create policy "banners: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'banners' and (storage.foldername(name))[1] = (select auth.uid())::text);
