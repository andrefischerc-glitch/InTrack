  // Configurações: uma seção por vez (abas ou configuracoes.html#secao, vindo do menu da engrenagem do perfil).
  //   Dados pessoais e Contato  tabela perfis (colunas em supabase/schema.sql); o e-mail é o da conta (Supabase Auth)
  //   Testes físicos            tabela testes e bucket privado "testes": público ou privado, destaque (até 3) e apagar
  //   Conta                     trocar a senha e sair
  const COLUNAS = "nascimento, telefone, altura_cm, peso_kg";
  const SECOES = ["dados", "contato", "testes", "conta"];
  const MAX_DESTAQUES = 3;
  const TIPOS = { salto: "Salto vertical", corrida: "Corrida" };
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const $ = id => document.getElementById(id);
  const folha = document.querySelector(".folha");
  const formDados = $("form-dados"), formContato = $("form-contato"), formSenha = $("form-senha");

  let uid = null, emailAtual = "";
  let testes = []; // linhas da tabela testes, cada uma com .url (link temporário do vídeo)

  // Aviso de um formulário: vermelho para erro, verde (ok) para sucesso.
  function avisar(id, texto, ok = false) {
    const el = $(id);
    el.textContent = texto;
    el.classList.toggle("ok", ok);
    el.hidden = !texto;
  }

  const numero = texto => texto.trim() === "" ? null : Number(texto.replace(",", "."));
  const faltaBanco = m => /column|relation|schema cache|does not exist|bucket/i.test(m);
  const AVISO_BANCO = "Falta atualizar o banco: rode de novo o supabase/schema.sql no Supabase.";

  // ---------- Seções: mostra só a do endereço (#dados, #contato, #testes, #conta) ----------
  function mostrarSecao() {
    const atual = SECOES.includes(location.hash.slice(1)) ? location.hash.slice(1) : SECOES[0];
    for (const chave of SECOES) $(`secao-${chave}`).hidden = chave !== atual;
    for (const a of document.querySelectorAll(".abas a")) {
      if (a.dataset.secao === atual) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", mostrarSecao);
  mostrarSecao();

  // ---------- Carregar ----------
  async function carregar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return window.location.replace("../conta/login.html?volta=../configuracoes/configuracoes.html");
    uid = data.session.user.id;
    emailAtual = data.session.user.email || "";
    formContato.elements.email.value = emailAtual;

    const r = await sb.from("perfis").select(COLUNAS).eq("id", uid).single();
    if (r.error) {
      console.error("configurações:", r.error.message);
      const texto = faltaBanco(r.error.message) ? AVISO_BANCO : "Não foi possível carregar os seus dados. Recarregue a página.";
      avisar("aviso-dados", texto);
      avisar("aviso-contato", texto);
    } else {
      const p = r.data;
      formDados.elements.nascimento.value = p.nascimento || "";
      formDados.elements.altura_cm.value = p.altura_cm ?? "";
      formDados.elements.peso_kg.value = p.peso_kg ?? "";
      formContato.elements.telefone.value = p.telefone || "";
    }
    folha.removeAttribute("aria-busy");
    carregarTestes();
  }

  // Erro ao salvar: mensagem que a pessoa entende.
  function explicar(err) {
    const m = String(err.message || err);
    console.error("configurações:", m);
    return faltaBanco(m) ? AVISO_BANCO
      : /already|registered|exists/i.test(m) ? "Este e-mail já é usado por outra conta."
      : /rate limit/i.test(m) ? "Muitas tentativas. Aguarde um pouco e tente de novo."
      : /23514|check/i.test(m) ? "Algum valor está fora do permitido. Confira os campos."
      : "Não foi possível salvar: " + m;
  }

  // Envia um formulário: trava o botão, roda a ação e mostra o resultado no aviso.
  async function enviar(form, idAviso, acao) {
    const botao = form.querySelector("button[type=submit]");
    botao.disabled = true;
    try {
      avisar(idAviso, await acao(), true);
    } catch (err) {
      avisar(idAviso, explicar(err));
    } finally {
      botao.disabled = false;
    }
  }

  // ---------- Dados pessoais ----------
  function lerDados() {
    const f = formDados.elements;
    const dados = { nascimento: f.nascimento.value || null, altura_cm: numero(f.altura_cm.value), peso_kg: numero(f.peso_kg.value) };
    if (dados.nascimento && (dados.nascimento > new Date().toISOString().slice(0, 10) || dados.nascimento < "1900-01-01")) {
      return [null, "Confira a data de nascimento."];
    }
    if (dados.altura_cm !== null && !(Number.isInteger(dados.altura_cm) && dados.altura_cm >= 100 && dados.altura_cm <= 250)) {
      return [null, "A altura deve ser em centímetros, entre 100 e 250."];
    }
    if (dados.peso_kg !== null && !(dados.peso_kg >= 20 && dados.peso_kg <= 250)) {
      return [null, "O peso deve ficar entre 20 e 250 kg."];
    }
    return [dados, ""];
  }

  formDados.addEventListener("submit", e => {
    e.preventDefault();
    avisar("aviso-dados", "");
    const [dados, erro] = lerDados();
    if (erro) return avisar("aviso-dados", erro);
    enviar(formDados, "aviso-dados", async () => {
      const { error } = await sb.from("perfis").update(dados).eq("id", uid);
      if (error) throw error;
      return "Dados salvos.";
    });
  });

  // ---------- Contato ----------
  formContato.addEventListener("submit", e => {
    e.preventDefault();
    avisar("aviso-contato", "");
    const email = formContato.elements.email.value.trim();
    if (!formContato.elements.email.checkValidity() || !email) return avisar("aviso-contato", "Escreva um e-mail válido.");
    const telefone = formContato.elements.telefone.value.trim() || null;
    if (telefone) {
      const digitos = telefone.replace(/\D/g, "").length;
      if (!/^[\d\s()+\-.]+$/.test(telefone) || digitos < 10 || digitos > 13) {
        return avisar("aviso-contato", "Escreva o telefone com DDD, como (41) 99999-9999.");
      }
    }
    enviar(formContato, "aviso-contato", async () => {
      const { error } = await sb.from("perfis").update({ telefone }).eq("id", uid);
      if (error) throw error;
      if (email.toLowerCase() === emailAtual.toLowerCase()) return "Contato salvo.";
      const r = await sb.auth.updateUser({ email }, { emailRedirectTo: window.location.href.split("#")[0] + "#contato" });
      if (r.error) throw r.error;
      return `Contato salvo. Enviamos um link para ${email}: o e-mail só muda depois que você abrir esse link.`;
    });
  });

  // ---------- Testes físicos: vídeos ----------
  const ritmoTexto = seg => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
  const marca = t => t.resultado == null ? "Sem resultado"
    : t.tipo === "salto" ? `${String(Number(t.resultado)).replace(".", ",")} cm` : `${ritmoTexto(Math.round(t.resultado))}/km`;
  const dataTexto = iso => {
    const d = new Date(iso);
    return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
  };

  async function carregarTestes() {
    const r = await sb.from("testes").select("id, tipo, resultado, video, publico, destaque, feito_em")
      .eq("atleta", uid).order("feito_em", { ascending: false });
    if (r.error) {
      console.error("testes:", r.error.message);
      return avisar("aviso-testes", faltaBanco(r.error.message) ? AVISO_BANCO : "Não foi possível carregar os vídeos. Recarregue a página.");
    }
    testes = r.data;
    if (testes.length) {
      const links = await sb.storage.from("testes").createSignedUrls(testes.map(t => t.video), 3600);
      if (links.error) console.warn("testes:", links.error.message);
      testes.forEach((t, i) => { t.url = links.data?.[i]?.signedUrl || ""; });
    }
    desenharTestes();
  }

  function elemento(nome, atributos = {}, ...filhos) {
    const el = document.createElement(nome);
    for (const [chave, valor] of Object.entries(atributos)) {
      if (chave in el && chave !== "type") el[chave] = valor; else el.setAttribute(chave, valor);
    }
    el.append(...filhos);
    return el;
  }

  function desenharTestes() {
    const destaques = testes.filter(t => t.destaque).length;
    $("testes-vazio").hidden = testes.length > 0;
    const contagem = $("contagem-destaques");
    contagem.hidden = testes.length === 0;
    contagem.textContent = `Em destaque: ${destaques} de ${MAX_DESTAQUES}`;

    $("lista-testes").replaceChildren(...testes.map(t => {
      const nomeGrupo = `quem-ve-${t.id}`;
      const opcao = (valor, texto) => elemento("label", { className: "opcao" },
        elemento("input", { type: "radio", name: nomeGrupo, value: valor, checked: t.publico === (valor === "publico") }), texto);
      const quemVe = elemento("fieldset", { className: "quem-ve" },
        elemento("legend", {}, "Quem vê"), opcao("privado", "Privado"), opcao("publico", "Público"));
      quemVe.addEventListener("change", e => mudar(t, { publico: e.target.value === "publico", ...(e.target.value === "privado" && { destaque: false }) }));

      const cheio = !t.destaque && destaques >= MAX_DESTAQUES;
      const estrela = elemento("button", {
        type: "button", className: "estrela", "aria-pressed": String(t.destaque),
        disabled: !t.publico || cheio,
        title: !t.publico ? "Só vídeos públicos podem ficar em destaque" : cheio ? `Máximo de ${MAX_DESTAQUES} destaques` : "",
      }, t.destaque ? "★ Em destaque" : "☆ Destacar");
      estrela.addEventListener("click", () => mudar(t, { destaque: !t.destaque }));

      const apagar = elemento("button", { type: "button", className: "texto" }, "Apagar");
      apagar.addEventListener("click", () => apagarTeste(t));

      const video = t.url
        ? elemento("video", { src: t.url, controls: true, playsInline: true, preload: "metadata" })
        : elemento("div", { className: "sem-video" }, "Vídeo indisponível");
      const dica = !t.publico ? elemento("p", { className: "dica" }, "Para destacar, deixe o vídeo público.")
        : cheio ? elemento("p", { className: "dica" }, `Você já tem ${MAX_DESTAQUES} destaques. Tire um para destacar este.`) : "";

      return elemento("article", { className: "video-teste" + (t.destaque ? " em-destaque" : "") },
        video,
        elemento("div", { className: "info" },
          elemento("p", { className: "marca" }, marca(t)),
          elemento("p", { className: "quando" }, `${TIPOS[t.tipo] || t.tipo} · ${dataTexto(t.feito_em)}`),
          quemVe,
          elemento("div", { className: "acoes" }, estrela, apagar),
          dica,
        ),
      );
    }));
  }

  // Muda público/privado ou destaque de um vídeo; se o banco recusar, a tela volta como estava.
  async function mudar(t, mudancas) {
    avisar("aviso-testes", "");
    const antes = { publico: t.publico, destaque: t.destaque };
    Object.assign(t, mudancas);
    desenharTestes();
    const { error } = await sb.from("testes").update(mudancas).eq("id", t.id);
    if (!error) return;
    Object.assign(t, antes);
    desenharTestes();
    const m = String(error.message || error);
    console.error("testes:", m);
    avisar("aviso-testes", /limite|destaques/i.test(m) ? `Você já tem ${MAX_DESTAQUES} destaques. Tire um antes.`
      : faltaBanco(m) ? AVISO_BANCO : "Não foi possível mudar o vídeo: " + m);
  }

  async function apagarTeste(t) {
    if (!confirm(`Apagar o vídeo de ${(TIPOS[t.tipo] || t.tipo).toLowerCase()} de ${dataTexto(t.feito_em)}? Não dá para desfazer.`)) return;
    avisar("aviso-testes", "");
    const { error } = await sb.from("testes").delete().eq("id", t.id);
    if (error) return avisar("aviso-testes", "Não foi possível apagar: " + error.message);
    await sb.storage.from("testes").remove([t.video]); // se falhar, só sobra o arquivo, sem nada apontando para ele
    testes = testes.filter(x => x !== t);
    desenharTestes();
    avisar("aviso-testes", "Vídeo apagado.", true);
  }

  // ---------- Conta ----------
  formSenha.addEventListener("submit", async e => {
    e.preventDefault();
    avisar("aviso-senha", "");
    const senha = formSenha.elements.senha.value, senha2 = formSenha.elements.senha2.value;
    if (senha.length < 8) return avisar("aviso-senha", "A senha nova precisa ter ao menos 8 caracteres.");
    if (senha !== senha2) return avisar("aviso-senha", "As duas senhas estão diferentes.");
    const botao = formSenha.querySelector("button");
    botao.disabled = true;
    try {
      const { error } = await sb.auth.updateUser({ password: senha });
      if (error) throw error;
      formSenha.reset();
      avisar("aviso-senha", "Senha trocada.", true);
    } catch (err) {
      const m = String(err.message || err);
      avisar("aviso-senha",
        /different from the old|same/i.test(m) ? "A senha nova precisa ser diferente da atual."
        : /weak|password/i.test(m) ? "Senha fraca. Use ao menos 8 caracteres, misturando letras e números."
        : /reauth|recent/i.test(m) ? "Por segurança, saia e entre de novo na conta antes de trocar a senha."
        : "Não foi possível trocar a senha: " + m);
    } finally {
      botao.disabled = false;
    }
  });

  $("sair").addEventListener("click", async () => {
    await sb.auth.signOut();
    window.location.replace("../conta/login.html");
  });

  carregar();
