  // Feed: troca de aba (feed.html#seguindo, #treinadores, #clubes, #em-alta) e os botões das publicações.
  // As publicações ainda são exemplo, fixas no HTML (codigos/feed/pagina.py): Curtir, Salvar e Seguir mudam só na tela.
  const ABAS = [...document.querySelectorAll(".abas a")].map(a => a.dataset.aba);

  // Página de dentro do app: sem login, vai para a entrada e volta para cá depois.
  sb.auth.getSession().then(({ data }) => {
    if (!data.session) window.location.replace("../conta/login.html?volta=../feed/feed.html");
  });

  // ---------- Abas: mostra só a lista do endereço ----------
  function mostrarAba() {
    const atual = ABAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : ABAS[0];
    for (const chave of ABAS) document.getElementById(`lista-${chave}`).hidden = chave !== atual;
    for (const a of document.querySelectorAll(".abas a")) {
      if (a.dataset.aba === atual) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", mostrarAba);
  mostrarAba();

  // ---------- Botões das publicações ----------
  const mil = n => n >= 1000 ? (n / 1000).toFixed(1).replace(".", ",").replace(",0", "") + " mil" : String(n);
  const alternar = botao => {
    const ligado = botao.getAttribute("aria-pressed") !== "true";
    botao.setAttribute("aria-pressed", String(ligado));
    return ligado;
  };

  document.querySelector(".folha").addEventListener("click", e => {
    const botao = e.target.closest("button");
    if (!botao) return;
    if (botao.classList.contains("curtir")) {
      const ligado = alternar(botao);
      const conta = botao.querySelector("span");
      conta.dataset.n = Number(conta.dataset.n) + (ligado ? 1 : -1);
      conta.textContent = mil(Number(conta.dataset.n));
    } else if (botao.classList.contains("salvar")) {
      alternar(botao);
    } else if (botao.classList.contains("seguir")) {
      botao.textContent = alternar(botao) ? "Seguindo" : "Seguir";
    }
  });
