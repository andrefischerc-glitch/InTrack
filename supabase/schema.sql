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

-- ---------- Vídeos dos testes físicos (Configurações > Testes físicos) ----------
-- Cada linha é um teste feito: o tipo, o resultado e o caminho do vídeo no bucket "testes" (testes/<id da pessoa>/x.webm).
-- O atleta escolhe quem vê cada vídeo (publico) e quais aparecem em destaque no perfil (até 3, e só vídeos públicos).
create table if not exists public.testes (
  id        uuid primary key default gen_random_uuid(),
  atleta    uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  tipo      text not null check (tipo in ('salto', 'corrida')),
  resultado numeric(5, 1),  -- salto: altura em cm; corrida: ritmo em segundos por km
  video     text not null unique,
  publico   boolean not null default false,  -- começa privado: só fica público quando a pessoa escolhe
  destaque  boolean not null default false,
  feito_em  timestamptz not null default now(),
  constraint testes_video_na_pasta check (video like atleta::text || '/%'),
  constraint testes_destaque_publico check (not destaque or publico),
  constraint testes_resultado check (
    resultado is null
    or (tipo = 'salto' and resultado between 1 and 150)
    or (tipo = 'corrida' and resultado between 120 and 1200)
  )
);
create index if not exists testes_atleta on public.testes (atleta, feito_em desc);

-- Quem está logado pode ler, guardar e apagar testes; editar, só a visibilidade e o destaque. As linhas são o RLS que decide.
grant select, insert, delete on public.testes to authenticated;
grant update (publico, destaque) on public.testes to authenticated;

alter table public.testes enable row level security;

drop policy if exists "testes: ver os proprios" on public.testes;
create policy "testes: ver os proprios" on public.testes for select to authenticated
  using (atleta = (select auth.uid()));

-- Para quando os perfis puderem ser vistos por outras pessoas: os vídeos públicos já ficam liberados para quem tem conta.
drop policy if exists "testes: ver os publicos" on public.testes;
create policy "testes: ver os publicos" on public.testes for select to authenticated
  using (publico);

drop policy if exists "testes: guardar" on public.testes;
create policy "testes: guardar" on public.testes for insert to authenticated
  with check (atleta = (select auth.uid()));

drop policy if exists "testes: editar" on public.testes;
create policy "testes: editar" on public.testes for update to authenticated
  using (atleta = (select auth.uid())) with check (atleta = (select auth.uid()));

drop policy if exists "testes: apagar" on public.testes;
create policy "testes: apagar" on public.testes for delete to authenticated
  using (atleta = (select auth.uid()));

-- No máximo 3 vídeos em destaque por atleta.
create or replace function public.limitar_destaques() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.destaque and (tg_op = 'INSERT' or not old.destaque) and
     (select count(*) from public.testes where atleta = new.atleta and destaque and id <> new.id) >= 3 then
    raise exception 'limite de 3 destaques' using errcode = 'P0001', hint = 'Tire um vídeo do destaque antes.';
  end if;
  return new;
end $$;

drop trigger if exists testes_limitar_destaques on public.testes;
create trigger testes_limitar_destaques before insert or update of destaque on public.testes
  for each row execute function public.limitar_destaques();

-- Bucket PRIVADO dos vídeos (sem link aberto: o site pede um link temporário). Até 50 MB, o máximo do plano grátis.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('testes', 'testes', false, 52428800, array['video/webm', 'video/mp4', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- A pessoa envia, vê e apaga os vídeos da própria pasta; os de outras pessoas, só os que estão marcados como públicos.
drop policy if exists "testes: ver os proprios videos" on storage.objects;
create policy "testes: ver os proprios videos" on storage.objects for select to authenticated
  using (bucket_id = 'testes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "testes: ver os videos publicos" on storage.objects;
create policy "testes: ver os videos publicos" on storage.objects for select to authenticated
  using (bucket_id = 'testes' and exists (select 1 from public.testes t where t.video = storage.objects.name and t.publico));

drop policy if exists "testes: enviar video" on storage.objects;
create policy "testes: enviar video" on storage.objects for insert to authenticated
  with check (bucket_id = 'testes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "testes: apagar video" on storage.objects;
create policy "testes: apagar video" on storage.objects for delete to authenticated
  using (bucket_id = 'testes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Publicações e comentários (botão Publicar e perfil) ----------
-- Por enquanto cada pessoa vê só as próprias publicações, no próprio perfil. Quando o feed for compartilhado, basta
-- uma política de select a mais em posts (por exemplo, para quem segue o autor): os comentários acompanham sozinhos.
create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  autor      uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  texto      text check (char_length(texto) <= 2200),
  midia      text unique,  -- caminho da foto ou do vídeo no bucket "posts" (posts/<id da pessoa>/x.jpg)
  midia_tipo text check (midia_tipo in ('foto', 'video')),
  criado_em  timestamptz not null default now(),
  constraint posts_tem_conteudo check (char_length(btrim(coalesce(texto, ''))) > 0 or midia is not null),
  constraint posts_midia_com_tipo check ((midia is null) = (midia_tipo is null)),
  constraint posts_midia_na_pasta check (midia is null or midia like autor::text || '/%')
);
create index if not exists posts_autor on public.posts (autor, criado_em desc);

grant select, insert, delete on public.posts to authenticated;  -- publicação não é editada: apaga e publica de novo
alter table public.posts enable row level security;

drop policy if exists "posts: ver os proprios" on public.posts;
create policy "posts: ver os proprios" on public.posts for select to authenticated
  using (autor = (select auth.uid()));

drop policy if exists "posts: publicar" on public.posts;
create policy "posts: publicar" on public.posts for insert to authenticated
  with check (autor = (select auth.uid()));

drop policy if exists "posts: apagar" on public.posts;
create policy "posts: apagar" on public.posts for delete to authenticated
  using (autor = (select auth.uid()));

-- Comentários: quem consegue ver a publicação vê e escreve os comentários dela (o RLS de posts vale dentro do exists).
create table if not exists public.comentarios (
  id        uuid primary key default gen_random_uuid(),
  post      uuid not null references public.posts (id) on delete cascade,  -- apagou a publicação, vão junto
  autor     uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  texto     text not null check (char_length(btrim(texto)) between 1 and 500),
  criado_em timestamptz not null default now()
);
create index if not exists comentarios_post on public.comentarios (post, criado_em);

grant select, insert, delete on public.comentarios to authenticated;
alter table public.comentarios enable row level security;

drop policy if exists "comentarios: ver" on public.comentarios;
create policy "comentarios: ver" on public.comentarios for select to authenticated
  using (exists (select 1 from public.posts p where p.id = comentarios.post));

drop policy if exists "comentarios: escrever" on public.comentarios;
create policy "comentarios: escrever" on public.comentarios for insert to authenticated
  with check (autor = (select auth.uid()) and exists (select 1 from public.posts p where p.id = comentarios.post));

-- Apaga quem escreveu o comentário ou o dono da publicação.
drop policy if exists "comentarios: apagar" on public.comentarios;
create policy "comentarios: apagar" on public.comentarios for delete to authenticated
  using (autor = (select auth.uid())
         or exists (select 1 from public.posts p where p.id = comentarios.post and p.autor = (select auth.uid())));

-- Bucket PRIVADO das fotos e vídeos das publicações (o site pede um link temporário). Até 50 MB por arquivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posts', 'posts', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "posts: ver os proprios arquivos" on storage.objects;
create policy "posts: ver os proprios arquivos" on storage.objects for select to authenticated
  using (bucket_id = 'posts' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "posts: enviar arquivo" on storage.objects;
create policy "posts: enviar arquivo" on storage.objects for insert to authenticated
  with check (bucket_id = 'posts' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "posts: apagar arquivo" on storage.objects;
create policy "posts: apagar arquivo" on storage.objects for delete to authenticated
  using (bucket_id = 'posts' and (storage.foldername(name))[1] = (select auth.uid())::text);
