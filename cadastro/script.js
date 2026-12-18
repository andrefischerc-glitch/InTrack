  // Cadastro ainda sem funcionamento: por enquanto, "Criar conta" abre a tela de salto.
  document.getElementById("cadastro").addEventListener("submit", e => {
    e.preventDefault();
    window.location.href = "../salto/index.html";
  });

  const senha = document.getElementById("senha"), ver = document.getElementById("ver");
  ver.addEventListener("click", () => {
    const mostrar = senha.type === "password";
    senha.type = mostrar ? "text" : "password";
    ver.textContent = mostrar ? "Ocultar" : "Mostrar";
    ver.setAttribute("aria-pressed", mostrar);
  });
