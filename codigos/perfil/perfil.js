  // Perfil: carrega os dados da pessoa logada (tabela perfis) e abre a janela de editar (o lápis).
  // Foto e banner vão para o Storage do Supabase (buckets "fotos" e "banners", pasta com o id da pessoa); a tabela guarda
  // só o caminho. Os recordes (salto e ritmo da corrida) ficam na própria tabela perfis.
  // Os vídeos em destaque vêm da tabela testes (escolhidos em Configurações > Testes físicos).
  // A engrenagem abre o menu das configurações. As publicações e os comentários ficam no posts.js.
  // Seguidores e seguindo ainda são exemplo, fixos no HTML.
  const CAMPOS = ["nome", "usuario", "esporte", "modalidade", "cidade", "bio"];
  const COLUNAS = "nome, usuario, esporte, modalidade, cidade, bio, foto, banner, salto_cm, salto_data, corrida_ritmo, corrida_data";
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

  // As duas imagens: onde ficam, formato do recorte (largura ÷ altura) e tamanho máximo salvo, em JPEG.
  const IMAGENS = {
    foto: { bucket: "fotos", proporcao: 1, largura: 480, padrao: "" },
    banner: { bucket: "banners", proporcao: 2, largura: 1500, padrao: "../imagens/cena.png" },
  };

  const $ = id => document.getElementById(id);
  const pista = document.querySelector(".pista"), cabeca = document.querySelector(".apresentacao");
  const dialogo = $("editar"), form = $("form-perfil"), salvar = form.querySelector(".principal");

  let perfil = null, uid = null;
  // Escolhas da janela aberta, aplicadas só no "Salvar": Blob novo (já recortado) ou "remover".
  const pendente = { foto: null, banner: null };

  const urlImagem = (tipo, caminho) =>
    caminho ? sb.storage.from(IMAGENS[tipo].bucket).getPublicUrl(caminho).data.publicUrl : IMAGENS[tipo].padrao;

  const iniciais = nome => {
    const p = (nome || "").trim().split(/\s+/).filter(Boolean);
    return ((p[0]?.[0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  };

  // ---------- Recordes: conversões ----------
  const ritmoTexto = seg => seg == null ? "" : `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
  const ritmoSegundos = texto => {
    const m = /^(\d{1,2}):([0-5]\d)$/.exec(texto.trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const numeroTexto = n => n == null ? "" : String(Number(n)).replace(".", ",");
  const dataCurta = iso => {
    if (!iso) return "—";
    const [ano, mes, dia] = iso.split("-").map(Number);
    return `${dia} ${MESES[mes - 1]}` + (ano !== new Date().getFullYear() ? ` ${ano}` : "");
  };
  const hoje = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  function mostrarRecorde(chave, valor, data) {
    $(`recorde-${chave}`).textContent = valor || "—";
    $(`unidade-${chave}`).hidden = !valor;
    $(`data-${chave}`).textContent = valor ? dataCurta(data) : "—";
  }

  // ---------- Mostrar o perfil ----------
  function mostrarAvatar(img, letras, src, nome) {
    img.hidden = !src;
    if (src) img.src = src; else img.removeAttribute("src");
    letras.textContent = src ? "" : iniciais(nome);
  }

  function mostrar(p) {
    $("nome-atleta").textContent = p.nome || "";
    $("arroba-usuario").textContent = p.usuario || "";
    const meta = [p.esporte, p.modalidade, p.cidade].filter(Boolean).join(" · ");
    $("meta").textContent = meta;
    $("meta").hidden = !meta;
    $("bio").textContent = p.bio || "";
    $("bio").hidden = !p.bio;
    $("banner").src = urlImagem("banner", p.banner);
    mostrarAvatar($("avatar"), $("avatar-iniciais"), urlImagem("foto", p.foto), p.nome);
    $("avatar").alt = p.foto ? `Foto de ${p.nome}` : "";
    mostrarRecorde("salto", numeroTexto(p.salto_cm), p.salto_data);
    mostrarRecorde("corrida", ritmoTexto(p.corrida_ritmo), p.corrida_data);
    document.title = `${p.nome} (@${p.usuario}) · InTrack`;
    pista.removeAttribute("aria-busy");
    cabeca.removeAttribute("aria-busy");
  }

  async function carregar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return window.location.replace("../conta/login.html?volta=../perfil/perfil.html");
    uid = data.session.user.id;
    let r = await sb.from("perfis").select(COLUNAS).eq("id", uid).single();
    if (r.error) {
      // Banco ainda sem as colunas novas (supabase/schema.sql não foi rodado de novo): mostra o que existe.
      console.warn("perfil:", r.error.message);
      r = await sb.from("perfis").select("nome, usuario, esporte").eq("id", uid).single();
    }
    if (r.error) return console.error("perfil:", r.error.message);
    perfil = r.data;
    mostrar(perfil);
    carregarDestaques();
  }

  // ---------- Destaques: até 3 vídeos de testes (bucket privado "testes", com link temporário) ----------
  const TIPOS = { salto: "Salto vertical", corrida: "Corrida" };
  const marca = t => t.resultado == null ? TIPOS[t.tipo]
    : t.tipo === "salto" ? `${numeroTexto(t.resultado)} cm` : `${ritmoTexto(Math.round(t.resultado))}/km`;

  async function carregarDestaques() {
    const r = await sb.from("testes").select("tipo, resultado, video, feito_em")
      .eq("atleta", uid).eq("destaque", true).order("feito_em", { ascending: false }).limit(3);
    if (r.error || !r.data.length) {
      if (r.error && !/testes|relation|schema cache/i.test(r.error.message)) console.warn("destaques:", r.error.message);
      return; // sem a tabela ainda, ou sem destaques: a seção fica escondida
    }
    const links = await sb.storage.from("testes").createSignedUrls(r.data.map(t => t.video), 3600);
    if (links.error) return console.warn("destaques:", links.error.message);
    const lista = $("lista-destaques");
    lista.replaceChildren(...r.data.map((t, i) => {
      const fig = document.createElement("figure");
      fig.className = "destaque";
      const video = document.createElement("video");
      Object.assign(video, { src: links.data[i]?.signedUrl || "", controls: true, playsInline: true, preload: "metadata", muted: true });
      const legenda = document.createElement("figcaption");
      const b = document.createElement("b");
      b.textContent = marca(t);
      legenda.append(b, `${TIPOS[t.tipo]} · ${dataCurta(t.feito_em.slice(0, 10))}`);
      fig.append(video, legenda);
      return fig;
    }));
    lista.closest("section").hidden = false;
  }

  // ---------- Engrenagem: menu das configurações ----------
  const botaoConfig = $("abrir-config"), menuConfig = $("menu-config");
  function menuAberto(aberto) {
    menuConfig.hidden = !aberto;
    botaoConfig.setAttribute("aria-expanded", String(aberto));
  }
  botaoConfig.addEventListener("click", e => {
    menuAberto(menuConfig.hidden);
    // Aberto pelo teclado (Enter ou espaço: e.detail é 0), o foco vai para o primeiro item; com o mouse, fica no botão.
    if (!menuConfig.hidden && e.detail === 0) menuConfig.querySelector("a").focus();
  });
  document.addEventListener("click", e => {
    if (!menuConfig.hidden && !e.target.closest(".config")) menuAberto(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !menuConfig.hidden) {
      menuAberto(false);
      botaoConfig.focus();
    }
  });

  // ---------- Abrir e fechar a janela ----------
  $("abrir-editar").addEventListener("click", () => {
    if (!perfil) return;
    aviso("");
    for (const campo of CAMPOS) form.elements[campo].value = perfil[campo] || "";
    // Esporte fora da lista (escrito em "Outro"): a lista fica em "Outro" e o nome vai para "Qual esporte?".
    const esporte = form.elements.esporte;
    const naLista = [...esporte.options].some(o => o.value === perfil.esporte && o.value !== "Outro");
    esporte.value = !perfil.esporte ? "" : naLista ? perfil.esporte : "Outro";
    outro.value = perfil.esporte && !naLista ? perfil.esporte : "";
    trocouEsporte();
    form.elements.salto_cm.value = perfil.salto_cm ?? "";
    form.elements.salto_data.value = perfil.salto_data || "";
    form.elements.corrida_ritmo.value = ritmoTexto(perfil.corrida_ritmo);
    form.elements.corrida_data.value = perfil.corrida_data || "";
    for (const tipo of Object.keys(IMAGENS)) {
      pendente[tipo] = null;
      mostrarPrevia(tipo, urlImagem(tipo, perfil[tipo]), Boolean(perfil[tipo]));
    }
    contar();
    dialogo.showModal();
  });
  $("fechar").addEventListener("click", () => dialogo.close());

  // Ao trocar o esporte: o exemplo de Modalidade acompanha (data-exemplo de cada opção, escrito em pagina.py) e,
  // com "Outro", aparece "Qual esporte?". Escondido, esse campo fica desligado e não é cobrado nem salvo.
  const modalidade = form.elements.modalidade, outro = form.elements.esporte_outro;
  function trocouEsporte() {
    const opcao = form.elements.esporte.selectedOptions[0];
    modalidade.placeholder = opcao?.dataset.exemplo || modalidade.dataset.padrao;
    const aberto = form.elements.esporte.value === "Outro";
    $("campo-outro").hidden = !aberto;
    outro.disabled = !aberto;
  }
  form.elements.esporte.addEventListener("change", () => {
    trocouEsporte();
    if (!outro.disabled) outro.focus();
  });

  const bio = form.elements.bio, contador = $("bio-contador");
  const contar = () => { contador.textContent = `${bio.value.length}/${bio.maxLength}`; };
  bio.addEventListener("input", contar);

  // ---------- Foto e banner: escolhe, recorta, reduz e mostra a prévia ----------
  function mostrarPrevia(tipo, src, tem) {
    const img = $(`${tipo}-previa`);
    if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
    if (tipo === "foto") mostrarAvatar(img, $("foto-iniciais"), src, form.elements.nome.value || perfil.nome);
    else img.src = src;
    $(`${tipo}-remover`).hidden = !tem;
  }

  for (const tipo of Object.keys(IMAGENS)) {
    const arquivo = $(`${tipo}-arquivo`);
    $(`${tipo}-trocar`).addEventListener("click", () => arquivo.click());
    arquivo.addEventListener("change", async () => {
      const escolhido = arquivo.files[0];
      arquivo.value = "";
      if (!escolhido) return;
      aviso("");
      if (!/^image\/(jpeg|png|webp)$/.test(escolhido.type)) return aviso("Use uma imagem JPG, PNG ou WebP.");
      try {
        pendente[tipo] = await recortar(escolhido, IMAGENS[tipo]);
        mostrarPrevia(tipo, URL.createObjectURL(pendente[tipo]), true);
      } catch {
        aviso("Não foi possível abrir esta imagem. Tente outra.");
      }
    });
    $(`${tipo}-remover`).addEventListener("click", () => {
      pendente[tipo] = "remover";
      mostrarPrevia(tipo, IMAGENS[tipo].padrao, false);
    });
  }

  async function recortar(arquivoImagem, { proporcao, largura: maxima }) {
    const img = new Image();
    const endereco = URL.createObjectURL(arquivoImagem);
    try {
      img.src = endereco;
      await img.decode();
    } finally {
      URL.revokeObjectURL(endereco);
    }
    const w = img.naturalWidth, h = img.naturalHeight;
    // Corta pelo centro até ficar no formato pedido (quadrado para a foto, 2:1 para o banner).
    let sx = 0, sy = 0, sw = w, sh = h;
    if (w / h > proporcao) { sw = h * proporcao; sx = (w - sw) / 2; } else { sh = w / proporcao; sy = (h - sh) / 2; }
    const largura = Math.round(Math.min(maxima, sw));
    const tela = document.createElement("canvas");
    tela.width = largura;
    tela.height = Math.round(largura / proporcao);
    tela.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, tela.width, tela.height);
    return new Promise((ok, erro) => tela.toBlob(b => b ? ok(b) : erro(new Error("toBlob")), "image/jpeg", 0.85));
  }

  // ---------- Salvar ----------
  function lerRecordes(dados) {
    const salto = form.elements.salto_cm.value.trim().replace(",", ".");
    const ritmo = form.elements.corrida_ritmo.value.trim();
    dados.salto_cm = salto ? Number(salto) : null;
    if (salto && !(dados.salto_cm >= 1 && dados.salto_cm <= 150)) return "O salto vertical deve ficar entre 1 e 150 cm.";
    dados.corrida_ritmo = ritmo ? ritmoSegundos(ritmo) : null;
    if (ritmo && dados.corrida_ritmo === null) return "Escreva o ritmo em minutos e segundos por km, como 4:52.";
    if (ritmo && !(dados.corrida_ritmo >= 120 && dados.corrida_ritmo <= 1200)) return "O ritmo deve ficar entre 2:00 e 20:00 por km.";
    dados.salto_data = salto ? form.elements.salto_data.value || hoje() : null;
    dados.corrida_data = ritmo ? form.elements.corrida_data.value || hoje() : null;
    return "";
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    aviso("");
    if (!form.reportValidity()) return;
    const dados = {};
    for (const campo of CAMPOS) dados[campo] = form.elements[campo].value.trim() || null;
    if (dados.esporte === "Outro") dados.esporte = outro.value.trim() || null;
    dados.usuario = (dados.usuario || "").replace(/^@/, "").toLowerCase();
    if (!dados.nome) return aviso("Escreva o seu nome.");
    if (!/^[a-z0-9_.]{3,20}$/.test(dados.usuario)) {
      return aviso("O nome de usuário deve ter de 3 a 20 letras minúsculas, números, ponto ou _.");
    }
    const erroRecorde = lerRecordes(dados);
    if (erroRecorde) return aviso(erroRecorde);

    salvar.disabled = true;
    const enviados = []; // [bucket, caminho] que subiram agora; se o perfil não salvar, são apagados
    try {
      if (dados.usuario !== perfil.usuario) {
        const livre = await sb.rpc("usuario_disponivel", { nome: dados.usuario });
        if (livre.error) throw livre.error;
        if (!livre.data) return aviso("Este nome de usuário já está em uso.");
      }
      for (const tipo of Object.keys(IMAGENS)) {
        const escolha = pendente[tipo], { bucket } = IMAGENS[tipo];
        if (escolha === "remover") dados[tipo] = null;
        else if (escolha) {
          const caminho = `${uid}/${Date.now()}.jpg`;
          const up = await sb.storage.from(bucket).upload(caminho, escolha, { contentType: "image/jpeg", cacheControl: "31536000" });
          if (up.error) throw up.error;
          enviados.push([bucket, caminho]);
          dados[tipo] = caminho;
        }
      }

      const { data, error } = await sb.from("perfis").update(dados).eq("id", uid).select(COLUNAS).single();
      if (error) throw error;
      enviados.length = 0; // ficaram no perfil: não apagar
      // Imagens antigas que não são mais usadas: apaga do Storage (se falhar, só sobra um arquivo).
      for (const tipo of Object.keys(IMAGENS)) {
        if (perfil[tipo] && perfil[tipo] !== data[tipo]) await sb.storage.from(IMAGENS[tipo].bucket).remove([perfil[tipo]]);
      }
      perfil = data;
      mostrar(perfil);
      dialogo.close();
      canal?.postMessage(perfil);
    } catch (err) {
      const m = String(err.message || err);
      aviso(err.code === "23505" ? "Este nome de usuário já está em uso."
        : /column|schema cache/i.test(m) ? "O banco ainda não tem os campos novos do perfil. Rode o supabase/schema.sql atualizado no Supabase."
        : /bucket/i.test(m) ? "O espaço para fotos e banners ainda não existe no Supabase. Rode o supabase/schema.sql atualizado."
        : /exceeded|too large|size/i.test(m) ? "Imagem grande demais. Use uma de até 5 MB."
        : err.code === "23514" ? "Algum recorde está fora do permitido. Confira os valores."
        : "Não foi possível salvar: " + m);
    } finally {
      for (const [bucket, caminho] of enviados) await sb.storage.from(bucket).remove([caminho]);
      salvar.disabled = false;
    }
  });

  // Perfil aberto em outra aba: quando uma salva, as outras se atualizam sem recarregar.
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("intrack-perfil") : null;
  canal?.addEventListener("message", e => {
    if (!perfil || dialogo.open) return;
    perfil = e.data;
    mostrar(perfil);
  });

  carregar();
