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

-- Quem está logado pode ler e editar a tabela pela API do site (sem isto: "permission denied for table perfis").
-- Quais linhas cada pessoa alcança é o RLS abaixo que decide. Visitantes sem login (anon) não acessam a tabela.
grant select, update on public.perfis to authenticated;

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
-- Campos que o atleta muda na janela de editar. foto e banner guardam o caminho da imagem no Storage.
-- Modalidade dentro do esporte (100 m rasos, salto em distância...). Substitui a antiga coluna posicao:
-- se ela existir, é renomeada e o que estava escrito nela é mantido.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'perfis' and column_name = 'posicao')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'perfis' and column_name = 'modalidade') then
    alter table public.perfis rename column posicao to modalidade;
  end if;
end $$;
alter table public.perfis add column if not exists modalidade text check (char_length(modalidade) <= 40);
alter table public.perfis add column if not exists cidade  text check (char_length(cidade) <= 60);
alter table public.perfis add column if not exists bio     text check (char_length(bio) <= 160);
alter table public.perfis add column if not exists banner  text;
alter table public.perfis add column if not exists foto    text;

-- Recordes mostrados no perfil: salto vertical em cm e ritmo da corrida em segundos por km (292 = 4:52/km).
alter table public.perfis add column if not exists salto_cm      numeric(4, 1) check (salto_cm between 1 and 150);
alter table public.perfis add column if not exists salto_data    date;
alter table public.perfis add column if not exists corrida_ritmo integer check (corrida_ritmo between 120 and 1200);
alter table public.perfis add column if not exists corrida_data  date;

-- Dados pessoais (tela de Configurações): só a própria pessoa vê. Quando os perfis ficarem visíveis para outras pessoas,
-- estas colunas (e nascimento) não podem entrar no que é público.
alter table public.perfis add column if not exists telefone  text check (char_length(telefone) <= 20);
alter table public.perfis add column if not exists altura_cm smallint check (altura_cm between 100 and 250);
alter table public.perfis add column if not exists peso_kg   numeric(4, 1) check (peso_kg between 20 and 250);

-- Buckets públicos de imagens (qualquer um vê pelo link); até 5 MB, só JPG, PNG ou WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
       ('fotos',   'fotos',   true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cada pessoa só envia, troca e apaga arquivos na pasta com o próprio id (banners/<id>/x.jpg, fotos/<id>/x.jpg).
drop policy if exists "banners: ver os proprios" on storage.objects;  -- nomes antigos, de antes das fotos
drop policy if exists "banners: enviar" on storage.objects;
drop policy if exists "banners: trocar" on storage.objects;
drop policy if exists "banners: apagar" on storage.objects;

drop policy if exists "imagens: ver as proprias" on storage.objects;
create policy "imagens: ver as proprias" on storage.objects for select to authenticated
  using (bucket_id in ('banners', 'fotos') and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "imagens: enviar" on storage.objects;
create policy "imagens: enviar" on storage.objects for insert to authenticated
  with check (bucket_id in ('banners', 'fotos') and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "imagens: trocar" on storage.objects;
create policy "imagens: trocar" on storage.objects for update to authenticated
  using (bucket_id in ('banners', 'fotos') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('banners', 'fotos') and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "imagens: apagar" on storage.objects;
create policy "imagens: apagar" on storage.objects for delete to authenticated
  using (bucket_id in ('banners', 'fotos') and (storage.foldername(name))[1] = (select auth.uid())::text);
