  const form = document.getElementById("cadastro");
  const botao = form.querySelector(".enviar");

  // "Outro" no esporte: mostra o campo "Qual esporte?". Escondido, ele fica desligado e não é cobrado nem enviado.
  const esporte = document.getElementById("esporte"), outro = document.getElementById("esporte_outro");
  esporte.addEventListener("change", () => {
    const aberto = esporte.value === "Outro";
    document.getElementById("campo-outro").hidden = !aberto;
    outro.disabled = !aberto;
    if (aberto) outro.focus();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    aviso("");
    if (!form.reportValidity()) return;
    const valor = id => document.getElementById(id).value.trim();
    const usuario = valor("usuario").replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(usuario)) {
      return aviso("O nome de usuário deve ter de 3 a 20 letras minúsculas, números, ponto ou _.");
    }
    botao.disabled = true;
    try {
      const livre = await sb.rpc("usuario_disponivel", { nome: usuario });
      if (livre.error) throw livre.error;
      if (!livre.data) return aviso("Este nome de usuário já está em uso.");

      const { data, error } = await sb.auth.signUp({
        email: valor("email"),
        password: document.getElementById("senha").value,
        options: {
          emailRedirectTo: new URL("../testes-fisicos/salto.html", window.location.href).href,
          data: { nome: valor("nome"), usuario, esporte: esporte.value === "Outro" ? valor("esporte_outro") : valor("esporte"), nascimento: valor("nascimento") },
        },
      });
      if (error) throw error;
      // Com e-mail já cadastrado o Supabase responde "sucesso" sem identidades; é assim que se detecta.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return aviso("Este e-mail já está cadastrado. Use \"Entrar\".");
      }
      if (data.session) window.location.href = "../testes-fisicos/salto.html";
      else aviso("Conta criada! Enviamos um link de confirmação para o seu e-mail.", true);
    } catch (err) {
      const m = String(err.message || err);
      aviso(/already registered/i.test(m) ? "Este e-mail já está cadastrado. Use \"Entrar\"."
        : /password/i.test(m) ? "Senha fraca ou curta demais. Use ao menos 8 caracteres."
        : /rate limit/i.test(m) ? "Muitas tentativas. Aguarde um pouco e tente de novo."
        : "Não foi possível criar a conta: " + m);
    } finally {
      botao.disabled = false;
    }
  });

  const senha = document.getElementById("senha"), ver = document.getElementById("ver");
  ver.addEventListener("click", () => {
    const mostrar = senha.type === "password";
    senha.type = mostrar ? "text" : "password";
    ver.textContent = mostrar ? "Ocultar" : "Mostrar";
    ver.setAttribute("aria-pressed", mostrar);
  });
