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
