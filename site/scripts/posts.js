  // Publicações do perfil (tabela posts) e os comentários de cada uma (tabela comentarios), em supabase/schema.sql.
  // Fotos e vídeos ficam no bucket privado "posts": o site pede links temporários (1 hora) para mostrar.
  // Novas publicações chegam pelo botão Publicar (comum/publicar.js), que avisa com o evento "intrack:publicado".
  // Por enquanto cada pessoa vê só as próprias publicações, então os comentários são os que aparecem no próprio perfil.
  (() => {
    const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
    const $ = id => document.getElementById(id);
    const grade = $("grade-posts"), janela = $("ver-post"), formComentar = $("form-comentar");

    let uid = null, posts = [], filtro = "todas", aberto = null;

    const urlFoto = caminho => caminho ? sb.storage.from("fotos").getPublicUrl(caminho).data.publicUrl : "";
    const iniciais = nome => {
      const p = (nome || "").trim().split(/\s+/).filter(Boolean);
      return ((p[0]?.[0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "?";
    };
    // "agora", "12 min", "3 h", "2 d" e, depois de uma semana, a data
    function quando(iso) {
      const d = new Date(iso), seg = (Date.now() - d) / 1000;
      if (seg < 60) return "agora";
      if (seg < 3600) return `${Math.floor(seg / 60)} min`;
      if (seg < 86400) return `${Math.floor(seg / 3600)} h`;
      if (seg < 7 * 86400) return `${Math.floor(seg / 86400)} d`;
      return `${d.getDate()} ${MESES[d.getMonth()]}` + (d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : "");
    }
    const tempoVideo = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    function avisar(texto) {
      $("vp-aviso").textContent = texto;
      $("vp-aviso").hidden = !texto;
    }
    function elemento(nome, classe, texto) {
      const el = document.createElement(nome);
      if (classe) el.className = classe;
      if (texto != null) el.textContent = texto;
      return el;
    }

    // ---------- Grade ----------
    async function carregar() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return; // perfil.js já manda para o login
      uid = data.session.user.id;
      const r = await sb.from("posts").select("id, texto, midia, midia_tipo, criado_em, comentarios(count)")
        .eq("autor", uid).order("criado_em", { ascending: false });
      if (r.error) {
        console.warn("publicações:", r.error.message);
        posts = [];
      } else {
        posts = r.data.map(p => ({ ...p, n: p.comentarios?.[0]?.count ?? 0 }));
        await assinar(posts);
      }
      desenhar();
    }

    // Links temporários das fotos e vídeos (um pedido só para todos).
    async function assinar(lista) {
      const com = lista.filter(p => p.midia && !p.url);
      if (!com.length) return;
      const r = await sb.storage.from("posts").createSignedUrls(com.map(p => p.midia), 3600);
      if (r.error) return console.warn("publicações:", r.error.message);
      com.forEach((p, i) => { p.url = r.data[i]?.signedUrl || ""; });
    }

    function quadro(p) {
      const b = elemento("button", `quadro ${p.midia_tipo || "so-texto"}`);
      b.type = "button";
      b.dataset.id = p.id;
      const resumo = (p.texto || "").slice(0, 80);
      b.setAttribute("aria-label", (p.midia_tipo === "video" ? "Vídeo" : p.midia_tipo === "foto" ? "Foto" : "Texto") +
        (resumo ? `: ${resumo}` : "") + `, ${p.n} comentário${p.n === 1 ? "" : "s"}`);
      if (p.midia_tipo === "foto") {
        const img = elemento("img");
        Object.assign(img, { src: p.url || "", alt: "", loading: "lazy" });
        b.append(img);
      } else if (p.midia_tipo === "video") {
        const v = elemento("video");
        Object.assign(v, { src: p.url ? p.url + "#t=0.1" : "", muted: true, preload: "metadata", playsInline: true });
        const dur = elemento("span", "duracao", "▶");
        v.addEventListener("loadedmetadata", () => { if (isFinite(v.duration)) dur.textContent = "▶ " + tempoVideo(v.duration); });
        b.append(v, dur);
      } else {
        b.append(elemento("span", "quadro-texto", p.texto || ""));
      }
      if (p.n) b.append(elemento("span", "quadro-n", `${p.n} coment.`));
      return b;
    }

    function desenhar() {
      const lista = filtro === "videos" ? posts.filter(p => p.midia_tipo === "video") : posts;
      grade.replaceChildren(...lista.map(quadro));
      grade.removeAttribute("aria-busy");
      $("n-publicacoes").textContent = String(posts.length);
      const vazio = lista.length === 0;
      $("posts-vazio").hidden = !vazio;
      $("posts-vazio-titulo").firstChild.textContent = filtro === "videos" && posts.length ? "Nenhum vídeo publicado ainda." : "Nenhuma publicação ainda.";
      $("posts-vazio-texto").textContent = filtro === "videos" ? "Use o botão Publicar e escolha um vídeo." : "Use o botão Publicar para postar uma foto, um vídeo ou só um texto.";
    }

    // Abas Publicações e Vídeos
    for (const aba of document.querySelectorAll(".publicacoes [role=tab]")) {
      aba.addEventListener("click", () => {
        filtro = aba.dataset.filtro;
        for (const outra of document.querySelectorAll(".publicacoes [role=tab]")) outra.setAttribute("aria-selected", String(outra === aba));
        desenhar();
      });
    }
    $("publicar-primeira").addEventListener("click", () => $("publicar").click());
    grade.addEventListener("click", e => {
      const b = e.target.closest(".quadro");
      if (b) abrir(posts.find(p => p.id === b.dataset.id));
    });

    window.addEventListener("intrack:publicado", async e => {
      const novo = { ...e.detail, n: 0 };
      await assinar([novo]);
      posts.unshift(novo);
      if (filtro === "videos" && novo.midia_tipo !== "video") document.querySelector(".publicacoes [data-filtro=todas]").click();
      else desenhar();
      $("publicacoes").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // ---------- Janela de uma publicação ----------
    async function abrir(p) {
      if (!p) return;
      aberto = p;
      avisar("");
      formComentar.reset();
      // Quem publicou: por enquanto é sempre a própria pessoa, já mostrada no topo do perfil.
      $("vp-usuario").textContent = "@" + ($("arroba-usuario").textContent || "");
      $("vp-data").textContent = " · " + quando(p.criado_em);
      const foto = $("avatar");
      $("vp-avatar").hidden = foto.hidden;
      if (!foto.hidden) $("vp-avatar").src = foto.src;
      $("vp-iniciais").textContent = foto.hidden ? $("avatar-iniciais").textContent : "";

      const midia = $("vp-midia");
      midia.replaceChildren();
      janela.classList.toggle("sem-midia", !p.midia);
      if (p.midia_tipo === "foto") {
        const img = elemento("img");
        Object.assign(img, { src: p.url || "", alt: p.texto ? `Foto: ${p.texto.slice(0, 80)}` : "Foto da publicação" });
        midia.append(img);
      } else if (p.midia_tipo === "video") {
        const v = elemento("video");
        Object.assign(v, { src: p.url || "", controls: true, playsInline: true, autoplay: true });
        midia.append(v);
      }
      $("vp-texto").textContent = p.texto || "";
      $("vp-texto").hidden = !p.texto;
      $("vp-comentarios").replaceChildren();
      $("vp-sem-comentarios").hidden = true;
      $("vp-n-comentarios").textContent = p.n ? `(${p.n})` : "";
      janela.showModal();
      $("vp-titulo").focus(); // sem isso o foco iria para o ×, com o contorno de teclado
      await carregarComentarios(p);
    }

    $("vp-fechar").addEventListener("click", () => janela.close());
    janela.addEventListener("click", e => { if (e.target === janela) janela.close(); }); // clique fora da janela
    janela.addEventListener("close", () => {
      $("vp-midia").querySelector("video")?.pause();
      $("vp-midia").replaceChildren();
      aberto = null;
    });

    // ---------- Comentários ----------
    async function carregarComentarios(p) {
      const r = await sb.from("comentarios").select("id, texto, criado_em, autor, perfis(nome, usuario, foto)")
        .eq("post", p.id).order("criado_em", { ascending: true });
      if (aberto !== p) return; // a janela foi fechada ou trocada enquanto carregava
      if (r.error) {
        console.error("comentários:", r.error.message);
        return avisar(/relation|schema cache|does not exist/i.test(r.error.message)
          ? "Falta atualizar o banco: rode de novo o supabase/schema.sql no Supabase." : "Não foi possível carregar os comentários.");
      }
      p.n = r.data.length;
      $("vp-comentarios").replaceChildren(...r.data.map(comentario));
      contarComentarios(p);
    }

    function comentario(c) {
      const li = elemento("li", "comentario");
      li.dataset.id = c.id;
      const nome = c.perfis?.nome || "Atleta";
      const av = elemento("div", "avatar vp-avatar");
      if (c.perfis?.foto) {
        const img = elemento("img");
        Object.assign(img, { src: urlFoto(c.perfis.foto), alt: "" });
        av.append(img);
      } else av.append(elemento("span", "", iniciais(nome)));
      const corpo = elemento("div", "comentario-corpo");
      const topo = elemento("p", "comentario-topo");
      topo.append(elemento("strong", "", c.perfis?.usuario ? "@" + c.perfis.usuario : nome), elemento("span", "", " · " + quando(c.criado_em)));
      corpo.append(topo, elemento("p", "comentario-texto", c.texto));
      // Apaga quem escreveu ou o dono da publicação (que, por enquanto, é sempre a própria pessoa).
      const apagar = elemento("button", "texto comentario-apagar", "Apagar");
      apagar.type = "button";
      apagar.setAttribute("aria-label", "Apagar comentário");
      corpo.append(apagar);
      li.append(av, corpo);
      return li;
    }

    function contarComentarios(p) {
      $("vp-n-comentarios").textContent = p.n ? `(${p.n})` : "";
      $("vp-sem-comentarios").hidden = p.n > 0;
      desenhar(); // o número no quadro da grade
    }

    formComentar.addEventListener("submit", async e => {
      e.preventDefault();
      avisar("");
      const p = aberto, campo = formComentar.elements.comentario, texto = campo.value.trim();
      if (!p) return;
      if (!texto) return campo.focus();
      const botao = formComentar.querySelector("button");
      botao.disabled = true;
      const r = await sb.from("comentarios").insert({ post: p.id, texto })
        .select("id, texto, criado_em, autor, perfis(nome, usuario, foto)").single();
      botao.disabled = false;
      if (r.error) {
        console.error("comentar:", r.error.message);
        return avisar("Não foi possível comentar: " + r.error.message);
      }
      campo.value = "";
      p.n += 1;
      const li = comentario(r.data);
      $("vp-comentarios").append(li);
      li.scrollIntoView({ block: "nearest" });
      contarComentarios(p);
    });

    $("vp-comentarios").addEventListener("click", async e => {
      const botao = e.target.closest(".comentario-apagar");
      if (!botao || !aberto) return;
      const li = botao.closest("li"), p = aberto;
      if (!confirm("Apagar este comentário?")) return;
      const { error } = await sb.from("comentarios").delete().eq("id", li.dataset.id);
      if (error) return avisar("Não foi possível apagar: " + error.message);
      li.remove();
      p.n -= 1;
      contarComentarios(p);
    });

    // ---------- Apagar a publicação (os comentários vão junto, pelo on delete cascade) ----------
    $("vp-apagar").addEventListener("click", async () => {
      const p = aberto;
      if (!p || !confirm("Apagar esta publicação? Os comentários dela também somem. Não dá para desfazer.")) return;
      const { error } = await sb.from("posts").delete().eq("id", p.id);
      if (error) return avisar("Não foi possível apagar: " + error.message);
      if (p.midia) await sb.storage.from("posts").remove([p.midia]); // se falhar, só sobra o arquivo
      posts = posts.filter(x => x !== p);
      janela.close();
      desenhar();
    });

    carregar();
  })();
