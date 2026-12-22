  const form = document.getElementById("login");
  const botao = form.querySelector(".enviar");

  form.addEventListener("submit", async e => {
    e.preventDefault();
    aviso("");
    if (!form.reportValidity()) return;
    botao.disabled = true;
    try {
      const { error } = await sb.auth.signInWithPassword({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("senha").value,
      });
      if (error) throw error;
      window.location.href = "../testes-fisicos/salto.html";
    } catch (err) {
      const m = String(err.message || err);
      aviso(/not confirmed/i.test(m) ? "Confirme seu e-mail antes de entrar (veja a caixa de entrada)."
        : /invalid login/i.test(m) ? "E-mail ou senha incorretos."
        : "Não foi possível entrar: " + m);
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
