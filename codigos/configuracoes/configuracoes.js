  // Configurações: dados pessoais e contato (tabela perfis, colunas em supabase/schema.sql), e-mail e senha da conta
  // (Supabase Auth) e sair. Os vídeos dos testes físicos ainda não são salvos: a seção mostra só o aviso, fixo no HTML.
  const COLUNAS = "nascimento, telefone, altura_cm, peso_kg";
  const $ = id => document.getElementById(id);
  const folha = document.querySelector(".folha");
  const formDados = $("form-dados"), formSenha = $("form-senha");

  let uid = null, emailAtual = "";

  // Aviso de um formulário: vermelho para erro, verde (ok) para sucesso.
  function avisar(id, texto, ok = false) {
    const el = $(id);
    el.textContent = texto;
    el.classList.toggle("ok", ok);
    el.hidden = !texto;
  }

  const numero = texto => texto.trim() === "" ? null : Number(texto.replace(",", "."));

  async function carregar() {
    const { data } = await sb.auth.getSession();
    if (!data.session) return window.location.replace("../conta/login.html?volta=../configuracoes/configuracoes.html");
    uid = data.session.user.id;
    emailAtual = data.session.user.email || "";
    formDados.elements.email.value = emailAtual;

    const r = await sb.from("perfis").select(COLUNAS).eq("id", uid).single();
    if (r.error) {
      console.error("configurações:", r.error.message);
      avisar("aviso-dados", /column/i.test(r.error.message)
        ? "Falta atualizar o banco: rode de novo o supabase/schema.sql no Supabase."
        : "Não foi possível carregar os seus dados. Recarregue a página.");
    } else {
      const p = r.data;
      formDados.elements.nascimento.value = p.nascimento || "";
      formDados.elements.telefone.value = p.telefone || "";
      formDados.elements.altura_cm.value = p.altura_cm ?? "";
      formDados.elements.peso_kg.value = p.peso_kg ?? "";
    }
    folha.removeAttribute("aria-busy");
  }

  // Confere os campos e devolve [dados para a tabela, mensagem de erro].
  function lerDados() {
    const f = formDados.elements;
    const dados = {
      nascimento: f.nascimento.value || null,
      telefone: f.telefone.value.trim() || null,
      altura_cm: numero(f.altura_cm.value),
      peso_kg: numero(f.peso_kg.value),
    };
    if (dados.nascimento && (dados.nascimento > new Date().toISOString().slice(0, 10) || dados.nascimento < "1900-01-01")) {
      return [null, "Confira a data de nascimento."];
    }
    if (dados.altura_cm !== null && !(Number.isInteger(dados.altura_cm) && dados.altura_cm >= 100 && dados.altura_cm <= 250)) {
      return [null, "A altura deve ser em centímetros, entre 100 e 250."];
    }
    if (dados.peso_kg !== null && !(dados.peso_kg >= 20 && dados.peso_kg <= 250)) {
      return [null, "O peso deve ficar entre 20 e 250 kg."];
    }
    if (dados.telefone) {
      const digitos = dados.telefone.replace(/\D/g, "").length;
      if (!/^[\d\s()+\-.]+$/.test(dados.telefone) || digitos < 10 || digitos > 13) {
        return [null, "Escreva o telefone com DDD, como (41) 99999-9999."];
      }
    }
    return [dados, ""];
  }

  formDados.addEventListener("submit", async e => {
    e.preventDefault();
    avisar("aviso-dados", "");
    const email = formDados.elements.email.value.trim();
    if (!formDados.elements.email.checkValidity() || !email) return avisar("aviso-dados", "Escreva um e-mail válido.");
    const [dados, erro] = lerDados();
    if (erro) return avisar("aviso-dados", erro);

    const botao = formDados.querySelector(".principal");
    botao.disabled = true;
    try {
      const { error } = await sb.from("perfis").update(dados).eq("id", uid);
      if (error) throw error;
      let texto = "Dados salvos.";
      if (email.toLowerCase() !== emailAtual.toLowerCase()) {
        const r = await sb.auth.updateUser({ email }, { emailRedirectTo: window.location.href.split("#")[0] });
        if (r.error) throw r.error;
        texto = `Dados salvos. Enviamos um link para ${email}: o e-mail só muda depois que você abrir esse link.`;
      }
      avisar("aviso-dados", texto, true);
    } catch (err) {
      const m = String(err.message || err);
      console.error("configurações:", m);
      avisar("aviso-dados",
        /column/i.test(m) ? "Falta atualizar o banco: rode de novo o supabase/schema.sql no Supabase."
        : /already|registered|exists/i.test(m) ? "Este e-mail já é usado por outra conta."
        : /rate limit/i.test(m) ? "Muitas tentativas. Aguarde um pouco e tente de novo."
        : /23514|check/i.test(m) ? "Algum valor está fora do permitido. Confira altura, peso e telefone."
        : "Não foi possível salvar: " + m);
    } finally {
      botao.disabled = false;
    }
  });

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
