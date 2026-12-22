// ---------- Configuração ----------
const VERSAO = "1.4.0";
const MEDIAPIPE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSAO}`;
const MODELO = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const TORNOZELO_ESQ = 27, TORNOZELO_DIR = 28;
const LIMIAR = 0.02;       // mesmo valor de ferramentas/salto.py
const RAIO_PADRAO = 0.1;   // raio do círculo dos pés, em alturas da imagem
let RAIO = RAIO_PADRAO;    // a pessoa ajusta na tela (ver "Interface")
const ACOMPANHA = 0.1;     // segundos que o círculo leva para seguir os pés no chão
const VOO_MINIMO = 0.1;    // segundos; abaixo disso é ruído da detecção
const VOO_MAXIMO = 1.2;    // segundos (1,77 m de altura); acima disso não é salto
const DURACAO_MAXIMA = 20; // segundos de gravação

const $ = id => document.getElementById(id);
// Linhas do corpo (esqueleto do MediaPipe) sobre o vídeo: desligadas para ficar mais limpo. true volta a mostrar.
const MOSTRAR_ESQUELETO = false;
const video = $("video"), esqueleto = $("esqueleto");
const numero = (v, casas) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

function avisar(texto, erro = false) {
  $("estado").textContent = texto;
  $("estado").classList.toggle("erro", erro);
}

// ---------- Cálculo ----------
// quadros: [{ t: segundos, x, y: ponto médio dos tornozelos, em alturas da imagem (y: 0 = topo, 1 = base) ou null }]

// O topo do círculo fica LIMIAR acima dos tornozelos, para perceber a saída logo no início.
const centroDoCirculo = pes => ({ x: pes.x, y: pes.y + RAIO - LIMIAR });

// Recebe o estado do círculo e um quadro; devolve o novo estado.
// pes: posição de referência no chão; saida: momento em que os pés saíram, ou null; voo: tempo do primeiro salto completo, ou 0.
// shortcut: não mede o movimento da câmera; se ela subir e voltar em menos de VOO_MAXIMO, conta como salto.
// Se isso acontecer na prática, rastrear o fundo da imagem.
const CIRCULO_INICIAL = { pes: null, saida: null, t: null, semCorpo: false, voo: 0 };
function acompanharPes(estado, { t, x, y }) {
  if (estado.voo) return estado; // já mediu; o resto do vídeo não interessa
  if (y === null) return { ...estado, semCorpo: true };

  const noLugar = { ...estado, pes: { x, y }, saida: null, t, semCorpo: false };
  if (!estado.pes) return noLugar;

  const centro = centroDoCirculo(estado.pes);
  const dentro = Math.hypot(x - centro.x, y - centro.y) <= RAIO;

  if (estado.saida === null) {
    if (dentro) {
      const k = 1 - Math.exp(-(t - estado.t) / ACOMPANHA);
      const { pes } = estado;
      return { ...noLugar, pes: { x: pes.x + (x - pes.x) * k, y: pes.y + (y - pes.y) * k } };
    }
    const subiu = y < estado.pes.y - LIMIAR / 2;
    // Saiu de lado, para baixo ou sem ser visto: o círculo só muda de lugar.
    return subiu && !estado.semCorpo ? { ...estado, saida: t, t } : noLugar;
  }

  const voo = t - estado.saida;
  if (voo > VOO_MAXIMO) return noLugar;
  if (!dentro) return { ...estado, t, semCorpo: false };
  // Se o corpo sumiu logo antes da volta, o momento da queda é desconhecido.
  if (estado.semCorpo || voo < VOO_MINIMO) return { ...noLugar, voo: 0 };
  return { ...noLugar, voo, decolagem: estado.saida, pouso: t, refY: estado.pes.y };
}

function medirSalto(quadros) {
  if (quadros.filter(q => q.y !== null).length < 10)
    throw new Error("O corpo não foi detectado. Grave com a pessoa inteira no quadro e boa luz.");

  const { voo, decolagem, pouso, refY } = quadros.reduce(acompanharPes, CIRCULO_INICIAL);
  if (!voo)
    throw new Error("Nenhum salto completo encontrado. Salte e volte ao mesmo lugar, com os pés sempre visíveis.");

  const fps = (quadros.length - 1) / (quadros[quadros.length - 1].t - quadros[0].t);
  const noVoo = quadros.filter(q => q.y !== null && q.t >= decolagem && q.t <= pouso);
  return {
    voo,
    altura: 9.81 * voo ** 2 / 8 * 100,
    margem: 9.81 * voo / 4 / fps * 100, // efeito de errar o tempo de voo em 1 quadro
    fps,
    decolagem, pouso,
    quadrosVoo: noVoo.length,
    subida: refY - Math.min(...noVoo.map(q => q.y)) // quanto o pé subiu, em alturas da imagem
  };
}

// ---------- MediaPipe ----------
let mediapipe; // promessa única: o modelo só é carregado uma vez
function carregarMediapipe() {
  mediapipe ??= (async () => {
    const { PoseLandmarker, FilesetResolver, DrawingUtils } = await import(`${MEDIAPIPE}/vision_bundle.mjs`);
    const arquivos = await FilesetResolver.forVisionTasks(`${MEDIAPIPE}/wasm`);
    const criar = delegate => PoseLandmarker.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: "VIDEO", numPoses: 1
    });
    const detector = await criar("GPU").catch(() => criar("CPU"));
    return { detector, PoseLandmarker, DrawingUtils };
  })();
  mediapipe.catch(() => { mediapipe = undefined; }); // permite tentar de novo
  return mediapipe;
}

let relogio = 0; // o MediaPipe exige tempos sempre crescentes, mesmo entre vídeos

// Amarelo com os pés no chão, vermelho enquanto estão fora.
function desenharCirculo(ctx, { pes, saida }) {
  const { width, height } = ctx.canvas;
  const centro = centroDoCirculo(pes);
  ctx.beginPath();
  ctx.arc(centro.x * height, centro.y * height, RAIO * height, 0, 2 * Math.PI);
  ctx.lineWidth = Math.max(2, width / 250);
  ctx.strokeStyle = saida === null ? "#ffb020" : "#d94848";
  ctx.stroke();
}

// Toca o vídeo devagar e passa cada quadro pelo MediaPipe, até o primeiro salto completo.
// teto: velocidade máxima de reprodução; a velocidade real se ajusta ao tempo que o aparelho leva por quadro.
function lerQuadros(url, velocidade, teto, mp) {
  return new Promise((resolve, reject) => {
    const quadros = [];
    const ctx = esqueleto.getContext("2d");
    const desenho = new mp.DrawingUtils(ctx);
    const base = relogio + 1000;
    let apresentados = 0, primeiro = null, circulo = CIRCULO_INICIAL;
    let msPorQuadro = null, periodo = null;

    const terminar = () => resolve({ quadros, perdidos: apresentados ? 1 - quadros.length / apresentados : 0, msPorQuadro, velocidade });

    const aoQuadro = (_, meta) => {
      try {
        primeiro ??= meta.presentedFrames;
        apresentados = meta.presentedFrames - primeiro + 1;
        const t = meta.mediaTime;
        if (!quadros.length || t > quadros[quadros.length - 1].t) {
          relogio = Math.max(relogio + 1, base + t * 1000);
          const inicioDeteccao = performance.now();
          const pontos = mp.detector.detectForVideo(video, relogio).landmarks[0];
          const gasto = performance.now() - inicioDeteccao;
          msPorQuadro = msPorQuadro === null ? gasto : msPorQuadro * 0.8 + gasto * 0.2;
          if (quadros.length) {
            const dt = t - quadros[quadros.length - 1].t;
            if (dt > 0.004) periodo = periodo === null ? dt : Math.min(periodo, dt); // quadros pulados dão dt maior e são ignorados
          }
          const media = eixo => pontos ? (pontos[TORNOZELO_ESQ][eixo] + pontos[TORNOZELO_DIR][eixo]) / 2 : null;
          const quadro = { t, x: pontos && media("x") * video.videoWidth / video.videoHeight, y: media("y") };
          quadros.push(quadro);
          if (quadros.length % 5 === 0 && periodo) {
            // Deixa o vídeo andar só o que o aparelho aguenta: cada quadro precisa de tempo para ser analisado.
            const ideal = Math.min(teto, Math.max(0.0625, periodo * 1000 / (msPorQuadro * 2)));
            if (Math.abs(ideal - velocidade) / velocidade > 0.25) {
              velocidade = ideal;
              video.playbackRate = ideal;
            }
          }
          circulo = acompanharPes(circulo, quadro);

          if (esqueleto.width !== video.videoWidth) esqueleto.width = video.videoWidth;
          if (esqueleto.height !== video.videoHeight) esqueleto.height = video.videoHeight;
          ctx.clearRect(0, 0, esqueleto.width, esqueleto.height);
          if (pontos && MOSTRAR_ESQUELETO) {
            const traco = Math.max(2, esqueleto.width / 250);
            desenho.drawConnectors(pontos, mp.PoseLandmarker.POSE_CONNECTIONS, { color: "#4cc79c", lineWidth: traco });
            desenho.drawLandmarks([pontos[TORNOZELO_ESQ], pontos[TORNOZELO_DIR]], { color: "#ffb020", radius: traco * 2 });
          }
          if (circulo.pes) desenharCirculo(ctx, circulo);
          avisar(`Analisando com o MediaPipe: ${quadros.length} quadros. Mantenha esta tela aberta.`);
          if (circulo.voo) { video.pause(); terminar(); return; }
        }
        video.requestVideoFrameCallback(aoQuadro);
      } catch (e) { reject(e); }
    };

    video.onended = terminar;
    video.onerror = () => reject(new Error("Este navegador não consegue abrir esse vídeo."));
    video.srcObject = null;
    video.src = url;
    video.defaultPlaybackRate = video.playbackRate = velocidade;
    video.requestVideoFrameCallback(aoQuadro);
    video.play().catch(reject);
  });
}

async function analisar(blob, origem) {
  ocupar(true);
  fecharCamera();
  guardarVideo(blob);
  try {
    avisar("Carregando o MediaPipe. Na primeira vez pode demorar um pouco.");
    const mp = await carregarMediapipe().catch(() => {
      throw new Error("Não foi possível carregar o MediaPipe. Verifique a internet e tente de novo.");
    });
    let leitura = await lerQuadros(urlVideo, 0.25, 0.5, mp);
    // Perdeu quadros: tenta de novo com metade da velocidade que o aparelho aguentou.
    if (leitura.perdidos > 0.05) { const mais = Math.max(0.0625, leitura.velocidade / 2); leitura = await lerQuadros(urlVideo, mais, mais, mp); }
    const salto = medirSalto(leitura.quadros);
    const diagnostico = {
      camera: origem, // null quando o vídeo veio de um arquivo
      resolucao: `${video.videoWidth}×${video.videoHeight}`,
      perdidos: leitura.perdidos, ms: leitura.msPorQuadro, velocidade: leitura.velocidade, quadros: leitura.quadros.length
    };
    tentativas.unshift({ quando: Date.now(), ...salto, ...diagnostico });
    salvarTentativas();
    mostrar();
    avisar(salto.fps < 24
      ? `Salto medido, mas o vídeo tem só ${numero(salto.fps, 0)} quadros por segundo. Com mais luz a câmera costuma entregar mais; a margem de erro é maior.`
      : "Salto medido.");
  } catch (e) {
    console.error(e);
    avisar(e.message || "Não foi possível analisar o vídeo.", true);
  } finally {
    video.onended = video.onerror = null;
    ocupar(false);
  }
}

// ---------- Câmera e gravação ----------
let infoCamera = null; // o que a câmera entregou de fato: largura, altura e fps
let camera = null, gravador = null, cronometro = null, urlVideo = null, extensao = "mp4";

async function abrirCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    avisar("A câmera só funciona em endereço https ou localhost. Você ainda pode usar um vídeo pronto.", true);
    return;
  }
  $("camera").disabled = true;
  try {
    camera = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }
    });
    esqueleto.getContext("2d").clearRect(0, 0, esqueleto.width, esqueleto.height);
    video.removeAttribute("src");
    video.srcObject = camera;
    video.defaultPlaybackRate = video.playbackRate = 1;
    await video.play();
    $("camera").hidden = true;
    $("gravar").hidden = false;
    const cfg = camera.getVideoTracks()[0].getSettings();
    infoCamera = { largura: cfg.width, altura: cfg.height, fps: cfg.frameRate ? Math.round(cfg.frameRate) : null };
    const descricao = infoCamera.largura ? ` (${infoCamera.largura}×${infoCamera.altura}${infoCamera.fps ? `, ${infoCamera.fps} fps` : ""})` : "";
    avisar(`Câmera pronta${descricao}. Grave a partir de uma posição parada, salte uma vez e pare após a queda.`
      + (infoCamera.fps && infoCamera.fps < 24 ? ` Atenção: a câmera entrega só ${infoCamera.fps} fps; com mais luz costuma subir.` : ""));
    carregarMediapipe().catch(() => {}); // adianta o download do modelo
  } catch (e) {
    console.error(e);
    fecharCamera();
    avisar(e.name === "NotAllowedError"
      ? "A câmera foi bloqueada. Libere a permissão no navegador e tente de novo."
      : "Não foi possível abrir a câmera. Veja se outro aplicativo está usando.", true);
  } finally {
    $("camera").disabled = false;
  }
}

function fecharCamera() {
  camera?.getTracks().forEach(t => t.stop());
  camera = null;
  video.srcObject = null;
  $("camera").hidden = false;
  $("gravar").hidden = true;
}

function alternarGravacao() {
  if (gravador?.state === "recording") { gravador.stop(); return; }

  const tipo = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp8", "video/webm"]
    .find(t => MediaRecorder.isTypeSupported(t));
  const partes = [];
  gravador = new MediaRecorder(camera, { mimeType: tipo, videoBitsPerSecond: 8_000_000 });
  gravador.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
  gravador.onstop = () => {
    clearInterval(cronometro);
    $("tempo").hidden = true;
    $("gravar").textContent = "Gravar";
    $("gravar").classList.remove("gravando");
    analisar(new Blob(partes, { type: gravador.mimeType }), infoCamera);
  };
  gravador.start();

  const inicio = performance.now();
  $("tempo").hidden = false;
  $("gravar").textContent = "Parar e medir";
  $("gravar").classList.add("gravando");
  $("rotuloArquivo").classList.add("desativado");
  $("arquivo").disabled = true;
  avisar("Gravando. Salte agora.");
  cronometro = setInterval(() => {
    const s = (performance.now() - inicio) / 1000;
    $("tempo").textContent = numero(s, 1) + " s";
    if (s >= DURACAO_MAXIMA && gravador.state === "recording") gravador.stop();
  }, 100);
}

function guardarVideo(blob) {
  if (urlVideo) URL.revokeObjectURL(urlVideo);
  urlVideo = URL.createObjectURL(blob);
  extensao = blob.type.includes("webm") ? "webm" : "mp4";
}

// ---------- Interface ----------
function ocupar(sim) {
  $("camera").disabled = $("arquivo").disabled = sim;
  $("rotuloArquivo").classList.toggle("desativado", sim);
  $("baixar").hidden = sim || !urlVideo;
}

// Tamanho do círculo: a pessoa ajusta no controle e a escolha fica guardada no aparelho.
function definirRaio(valor, salvar = true) {
  const v = Math.min(0.2, Math.max(0.05, Number(valor) || RAIO_PADRAO));
  RAIO = v;
  $("raio").value = Math.round(v * 100);
  $("raioValor").textContent = Math.round(v * 100) + "%";
  if (salvar) try { localStorage.setItem("raio", String(v)); } catch {}
}
$("raio").addEventListener("input", () => definirRaio($("raio").value / 100));
$("raioPadrao").addEventListener("click", () => definirRaio(RAIO_PADRAO));
let raioGuardado = null;
try { raioGuardado = localStorage.getItem("raio"); } catch {}
definirRaio(raioGuardado === null ? RAIO_PADRAO : raioGuardado, false);

let tentativas = [];
try { tentativas = JSON.parse(localStorage.getItem("saltos")) || []; } catch {}
function salvarTentativas() {
  try { localStorage.setItem("saltos", JSON.stringify(tentativas)); } catch {}
}

// Linhas de diagnóstico do último salto: [rótulo, valor].
function linhasDetalhes(t) {
  const c = t.camera;
  return [
    ["Origem", c ? "Câmera do aparelho" : "Arquivo de vídeo"],
    ["Câmera entregou", c?.largura ? `${c.largura}×${c.altura}${c.fps ? `, ${c.fps} fps` : ""}` : "–"],
    ["Resolução do vídeo", t.resolucao ?? "–"],
    ["Quadros analisados", t.quadros ?? "–"],
    ["Quadros perdidos", t.perdidos == null ? "–" : numero(t.perdidos * 100, 0) + " %"],
    ["Tempo por quadro", t.ms == null ? "–" : numero(t.ms, 0) + " ms"],
    ["Velocidade da análise", t.velocidade == null ? "–" : numero(t.velocidade, 2) + "x"],
    ["Pés saíram em", t.decolagem == null ? "–" : numero(t.decolagem, 3) + " s"],
    ["Pés voltaram em", t.pouso == null ? "–" : numero(t.pouso, 3) + " s"],
    ["Quadros no ar", t.quadrosVoo ?? "–"],
    ["Subida do pé", t.subida == null ? "–" : numero(t.subida * 100, 1) + " % da imagem"]
  ];
}

function mostrarDetalhes(ultimo) {
  $("detalhes").hidden = !ultimo;
  if (!ultimo) return;
  $("detalhesLista").replaceChildren(...linhasDetalhes(ultimo).flatMap(([rotulo, valor]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = rotulo;
    dd.textContent = valor;
    return [dt, dd];
  }));
}

function mostrar() {
  const ultimo = tentativas[0];
  $("altura").textContent = ultimo ? numero(ultimo.altura, 1) : "–";
  $("margem").textContent = ultimo
    ? `Um quadro de erro muda cerca de ${numero(ultimo.margem, 1)} cm.` : "Grave um vídeo para medir.";
  $("voo").textContent = ultimo ? numero(ultimo.voo, 3) + " s" : "–";
  $("fps").textContent = ultimo ? numero(ultimo.fps, 0) : "–";
  $("melhor").textContent = ultimo ? numero(Math.max(...tentativas.map(t => t.altura)), 1) + " cm" : "–";
  $("blocoHistorico").hidden = !ultimo;
  mostrarDetalhes(ultimo);
  $("historico").replaceChildren(...tentativas.slice(0, 10).map(t => {
    const linha = document.createElement("tr");
    const quando = new Date(t.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    for (const texto of [quando, numero(t.voo, 3) + " s", numero(t.altura, 1) + " cm"])
      linha.insertCell().textContent = texto;
    return linha;
  }));
}

$("camera").onclick = abrirCamera;
$("gravar").onclick = alternarGravacao;
$("arquivo").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) analisar(f, null); };
$("baixar").onclick = () => {
  const a = document.createElement("a");
  a.href = urlVideo;
  a.download = `salto.${extensao}`;
  a.click();
};
$("copiar").onclick = async () => {
  const t = tentativas[0];
  if (!t) return;
  const texto = [`Altura: ${numero(t.altura, 1)} cm`, `Tempo de voo: ${numero(t.voo, 3)} s`, `FPS do vídeo: ${numero(t.fps, 1)}`,
    ...linhasDetalhes(t).map(([r, v]) => `${r}: ${v}`), navigator.userAgent].join("\n");
  try { await navigator.clipboard.writeText(texto); avisar("Diagnóstico copiado."); }
  catch { avisar("Não foi possível copiar. Tire uma foto da tela com os detalhes.", true); }
};
$("limpar").onclick = () => {
  if (confirm("Apagar todas as tentativas salvas neste aparelho?")) { tentativas = []; salvarTentativas(); mostrar(); }
};
mostrar();
