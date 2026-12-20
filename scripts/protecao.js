  // Página protegida: sem login, volta para a tela de entrada. Também liga o botão "Sair".
  sb.auth.getSession().then(({ data }) => {
    if (!data.session) window.location.replace("../login/login.html");
  });
  document.getElementById("sair").addEventListener("click", async () => {
    await sb.auth.signOut();
    window.location.replace("../login/login.html");
  });
