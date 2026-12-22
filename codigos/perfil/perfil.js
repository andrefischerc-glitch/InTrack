  // Perfil: carrega os dados da pessoa logada (tabela perfis), abre o "Editar perfil" e troca o banner.
  // O banner vai para o Storage do Supabase (bucket "banners", pasta com o id da pessoa); a tabela guarda só o caminho.
  // Recordes, números e publicações ainda são exemplo, fixos no HTML.
  const BANNER_PADRAO = "../imagens/cena.png";
  const BANNER_LARGURA = 1500; // o banner é salvo com no máximo 1500 × 750 px, em JPEG
  const CAMPOS = ["nome", "usuario", "esporte", "posicao", "cidade", "bio"];

  const $ = id => document.getElementById(id);
  const pista = document.querySelector(".pista"), cabeca = document.querySelector(".apresentacao");
  const dialogo = $("editar"), form = $("form-perfil"), salvar = form.querySelector(".principal");
  const previa = $("banner-previa"), arquivo = $("banner-arquivo"), remover = $("banner-remover");

  let perfil = null, uid = null;
  let novoBanner = null; // Blob já recortado, esperando o "Salvar"
  let tirarBanner = false;

  const urlBanner = caminho => caminho ? sb.storage.from("banners").getPublicUrl(caminho).data.publicUrl : BANNER_PADRAO;

  function mostrar(p) {
    const partes = (p.nome || "").trim().split(/\s+/);
    $("nome-primeiro").textContent = partes[0] || "";
    $("nome-fecho").textContent = partes.length > 1 ? partes[partes.length - 1] : "";
    $("nome-atleta").title = p.nome || "";
    $("arroba-usuario").textContent = p.usuario || "";
    const meta = [p.esporte, p.posicao, p.cidade].filter(Boolean).join(" · ");
    $("meta").textContent = meta;
    $("meta").hidden = !meta;
    $("bio").textContent = p.bio || "";
    $("bio").hidden = !p.bio;
    $("banner").src = urlBanner(p.banner);
    document.title = `${p.nome} (@${p.usuario}) · InTrack`;
    pista.removeAttribute("aria-busy");
    cabeca.removeAttribute("aria-busy");
  }

  async function carregar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return window.location.replace("../conta/login.html?volta=../perfil/perfil.html");
    uid = data.session.user.id;
    let r = await sb.from("perfis").select("nome, usuario, esporte, posicao, cidade, bio, banner").eq("id", uid).single();
    if (r.error) {
      // Banco ainda sem as colunas novas (supabase/schema.sql não foi rodado de novo): mostra o que existe.
      console.warn("perfil:", r.error.message);
      r = await sb.from("perfis").select("nome, usuario, esporte").eq("id", uid).single();
    }
    if (r.error) return console.error("perfil:", r.error.message);
    perfil = r.data;
    mostrar(perfil);
  }

  // ---------- Editar perfil ----------
  $("abrir-editar").addEventListener("click", () => {
    if (!perfil) return;
    aviso("");
    for (const campo of CAMPOS) form.elements[campo].value = perfil[campo] || "";
    const esporte = form.elements.esporte;
    if (perfil.esporte && ![...esporte.options].some(o => o.value === perfil.esporte)) {
      esporte.add(new Option(perfil.esporte, perfil.esporte));
      esporte.value = perfil.esporte;
    }
    novoBanner = null;
    tirarBanner = false;
    mostrarPrevia(urlBanner(perfil.banner), Boolean(perfil.banner));
    contar();
    dialogo.showModal();
  });
  $("fechar").addEventListener("click", () => dialogo.close());

  const bio = form.elements.bio, contador = $("bio-contador");
  const contar = () => { contador.textContent = `${bio.value.length}/${bio.maxLength}`; };
  bio.addEventListener("input", contar);

  function mostrarPrevia(src, temBanner) {
    if (previa.src.startsWith("blob:")) URL.revokeObjectURL(previa.src);
    previa.src = src;
    remover.hidden = !temBanner;
  }

  // ---------- Banner: escolhe, recorta em 2:1 e reduz antes de enviar ----------
  $("banner-trocar").addEventListener("click", () => arquivo.click());
  arquivo.addEventListener("change", async () => {
    const escolhido = arquivo.files[0];
    arquivo.value = "";
    if (!escolhido) return;
    aviso("");
    if (!/^image\/(jpeg|png|webp)$/.test(escolhido.type)) return aviso("Use uma imagem JPG, PNG ou WebP.");
    try {
      novoBanner = await recortar(escolhido);
      tirarBanner = false;
      mostrarPrevia(URL.createObjectURL(novoBanner), true);
    } catch {
      aviso("Não foi possível abrir esta imagem. Tente outra.");
    }
  });
  remover.addEventListener("click", () => {
    novoBanner = null;
    tirarBanner = true;
    mostrarPrevia(BANNER_PADRAO, false);
  });

  async function recortar(arquivoImagem) {
    const img = new Image();
    const endereco = URL.createObjectURL(arquivoImagem);
    try {
      img.src = endereco;
      await img.decode();
    } finally {
      URL.revokeObjectURL(endereco);
    }
    const w = img.naturalWidth, h = img.naturalHeight;
    // Corta pelo centro para ficar com o dobro de largura que de altura.
    let sx = 0, sy = 0, sw = w, sh = h;
    if (w / h > 2) { sw = h * 2; sx = (w - sw) / 2; } else { sh = w / 2; sy = (h - sh) / 2; }
    const largura = Math.round(Math.min(BANNER_LARGURA, sw));
    const tela = document.createElement("canvas");
    tela.width = largura;
    tela.height = Math.round(largura / 2);
    tela.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, tela.width, tela.height);
    return new Promise((ok, erro) => tela.toBlob(b => b ? ok(b) : erro(new Error("toBlob")), "image/jpeg", 0.85));
  }

  // ---------- Salvar ----------
  form.addEventListener("submit", async e => {
    e.preventDefault();
    aviso("");
    if (!form.reportValidity()) return;
    const dados = {};
    for (const campo of CAMPOS) dados[campo] = form.elements[campo].value.trim() || null;
    dados.usuario = (dados.usuario || "").replace(/^@/, "").toLowerCase();
    if (!dados.nome) return aviso("Escreva o seu nome.");
    if (!/^[a-z0-9_.]{3,20}$/.test(dados.usuario)) {
      return aviso("O nome de usuário deve ter de 3 a 20 letras minúsculas, números, ponto ou _.");
    }

    salvar.disabled = true;
    const antigo = perfil.banner || null;
    let enviado = null;
    try {
      if (dados.usuario !== perfil.usuario) {
        const livre = await sb.rpc("usuario_disponivel", { nome: dados.usuario });
        if (livre.error) throw livre.error;
        if (!livre.data) return aviso("Este nome de usuário já está em uso.");
      }
      if (novoBanner) {
        enviado = `${uid}/${Date.now()}.jpg`;
        const up = await sb.storage.from("banners").upload(enviado, novoBanner, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (up.error) throw up.error;
        dados.banner = enviado;
      } else if (tirarBanner) {
        dados.banner = null;
      }

      const { data, error } = await sb.from("perfis").update(dados).eq("id", uid)
        .select("nome, usuario, esporte, posicao, cidade, bio, banner").single();
      if (error) throw error;
      enviado = null; // ficou no perfil: não apagar
      // O banner antigo não é mais usado: apaga do Storage (se falhar, só sobra um arquivo).
      if (antigo && antigo !== data.banner) await sb.storage.from("banners").remove([antigo]);
      perfil = data;
      mostrar(perfil);
      dialogo.close();
      canal?.postMessage(perfil);
    } catch (err) {
      const m = String(err.message || err);
      aviso(err.code === "23505" ? "Este nome de usuário já está em uso."
        : /column|schema cache/i.test(m) ? "O banco ainda não tem os campos novos do perfil. Rode o supabase/schema.sql atualizado no Supabase."
        : /bucket/i.test(m) ? "O espaço para banners ainda não existe no Supabase. Rode o supabase/schema.sql atualizado."
        : /exceeded|too large|size/i.test(m) ? "Imagem grande demais. Use uma de até 5 MB."
        : "Não foi possível salvar: " + m);
    } finally {
      // Se o banner subiu mas o perfil não foi salvo, não deixa o arquivo sobrando.
      if (enviado) await sb.storage.from("banners").remove([enviado]);
      salvar.disabled = false;
    }
  });

  // Perfil aberto em outra aba (ou na outra tela da prévia): quando uma salva, as outras se atualizam sem recarregar.
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("intrack-perfil") : null;
  canal?.addEventListener("message", e => {
    if (!perfil || dialogo.open) return;
    perfil = e.data;
    mostrar(perfil);
  });

  carregar();
