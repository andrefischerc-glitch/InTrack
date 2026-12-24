  // Botão Publicar do menu (todas as telas de dentro): abre a janela de nova publicação (HTML em comum/publicar.py).
  // A foto ou o vídeo vai para o bucket privado "posts" (posts/<id da pessoa>/<id novo>.jpg) e a publicação para a tabela
  // posts (supabase/schema.sql). Depois: no perfil, a grade se atualiza (evento "intrack:publicado", ouvido em posts.js);
  // em outra tela, vai para o perfil, que é onde as publicações aparecem por enquanto.
  // Fica dentro de uma função para os nomes daqui não se misturarem com os do script da tela.
  (() => {
    const LIMITE = { foto: 10 * 1024 * 1024, video: 50 * 1024 * 1024 };
    const EXTENSOES = {
      "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
      "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
    };
    const $ = id => document.getElementById(id);
    const janela = $("publicar-janela");
    if (!janela) return;
    const form = $("form-publicar"), texto = $("publicar-texto");
    const arquivo = $("publicar-arquivo"), foto = $("publicar-foto"), video = $("publicar-video");
    const botao = form.querySelector(".pj-principal");

    let escolhido = null, previa = null; // o arquivo escolhido e o endereço temporário da prévia

    function avisar(mensagem) {
      $("publicar-aviso").textContent = mensagem;
      $("publicar-aviso").hidden = !mensagem;
    }
    function contar() {
      $("publicar-contador").textContent = `${texto.value.length}/${texto.maxLength}`;
    }
    function mostrarArquivo(novo) {
      if (previa) URL.revokeObjectURL(previa);
      escolhido = novo;
      previa = novo ? URL.createObjectURL(novo) : null;
      const tipo = novo ? tipoDe(novo) : null;
      foto.hidden = tipo !== "foto";
      video.hidden = tipo !== "video";
      if (tipo === "foto") foto.src = previa; else foto.removeAttribute("src");
      if (tipo === "video") video.src = previa; else { video.removeAttribute("src"); video.load(); }
      $("publicar-remover").hidden = !novo;
      $("publicar-escolher").textContent = novo ? "Trocar" : "Adicionar foto ou vídeo";
    }
    const tipoDe = f => f.type.startsWith("video/") ? "video" : "foto";

    $("publicar").addEventListener("click", () => {
      form.reset();
      mostrarArquivo(null);
      avisar("");
      contar();
      janela.showModal();
      $("publicar-titulo").focus();
    });
    $("publicar-fechar").addEventListener("click", () => janela.close());
    janela.addEventListener("close", () => mostrarArquivo(null));
    texto.addEventListener("input", contar);
    $("publicar-escolher").addEventListener("click", () => arquivo.click());
    $("publicar-remover").addEventListener("click", () => mostrarArquivo(null));

    arquivo.addEventListener("change", () => {
      const novo = arquivo.files[0];
      arquivo.value = ""; // escolher o mesmo arquivo de novo também dispara o change
      if (!novo) return;
      avisar("");
      if (!EXTENSOES[novo.type]) return avisar("Formato não aceito. Use foto JPG, PNG ou WebP, ou vídeo MP4, WebM ou MOV.");
      const tipo = tipoDe(novo);
      if (novo.size > LIMITE[tipo]) return avisar(tipo === "foto" ? "Foto grande demais: o máximo é 10 MB." : "Vídeo grande demais: o máximo é 50 MB.");
      mostrarArquivo(novo);
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      avisar("");
      const legenda = texto.value.trim();
      if (!legenda && !escolhido) return avisar("Escreva uma legenda ou adicione uma foto ou vídeo.");

      botao.disabled = true;
      let enviado = null;
      try {
        const { data } = await sb.auth.getSession();
        if (!data.session) return window.location.replace("../conta/login.html");
        const dados = { texto: legenda || null, midia: null, midia_tipo: null };
        if (escolhido) {
          enviado = `${data.session.user.id}/${crypto.randomUUID()}.${EXTENSOES[escolhido.type]}`;
          const up = await sb.storage.from("posts").upload(enviado, escolhido, { contentType: escolhido.type });
          if (up.error) throw up.error;
          dados.midia = enviado;
          dados.midia_tipo = tipoDe(escolhido);
        }
        const r = await sb.from("posts").insert(dados).select("id, texto, midia, midia_tipo, criado_em").single();
        if (r.error) throw r.error;
        enviado = null; // ficou na publicação: não apagar
        janela.close();
        if (location.pathname.includes("/perfil/")) {
          window.dispatchEvent(new CustomEvent("intrack:publicado", { detail: r.data }));
        } else {
          window.location.href = "../perfil/perfil.html#publicacoes";
        }
      } catch (err) {
        const m = String(err.message || err);
        console.error("publicar:", m);
        avisar(/relation|schema cache|does not exist|bucket/i.test(m) ? "Falta atualizar o banco: rode de novo o supabase/schema.sql no Supabase."
          : /exceeded|too large|size/i.test(m) ? "Arquivo grande demais para enviar."
          : /mime|type/i.test(m) ? "Formato não aceito."
          : "Não foi possível publicar: " + m);
      } finally {
        if (enviado) await sb.storage.from("posts").remove([enviado]); // falhou depois do envio: não deixa o arquivo solto
        botao.disabled = false;
      }
    });
  })();
