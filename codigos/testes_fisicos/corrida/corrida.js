// ---------- Configuração ----------
// A página de corrida usa o mesmo caminho do salto (câmera, gravação e MediaPipe); o cálculo está em corrida_calculo.js.
const VERSAO = "1.4.0";
const MEDIAPIPE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSAO}`;
// Modelo "heavy": mais lento e maior (~30 MB) que o "full", mas erra bem menos as pernas quando há coisas em volta (esteira).
const MODELO = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task";
const PONTOS = {
  nariz: 0, ombroE: 11, ombroD: 12, quadrilE: 23, quadrilD: 24, joelhoE: 25, joelhoD: 26,
  tornozeloE: 27, tornozeloD: 28, calcanharE: 29, calcanharD: 30, dedoE: 31, dedoD: 32
};
const VISIBILIDADE_MINIMA = 0.3;
const DURACAO_MAXIMA = 20; // segundos de gravação

const $ = id => document.getElementById(id);
// Linhas do corpo (esqueleto do MediaPipe) sobre o vídeo: desligadas para ficar mais limpo. true volta a mostrar.
const MOSTRAR_ESQUELETO = false;
const video = $("video"), esqueleto = $("esqueleto");
const numero = (v, casas) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

const DICAS_POR_VISTA = {
  lateral: "Câmera parada, de lado e na altura do quadril, a uns 3 a 5 metros. Deixe o corpo inteiro no quadro e corra atravessando a imagem (ou na esteira). Grave de 8 a 15 segundos.",
  frontal: "Câmera parada, na altura da cintura, de frente ou de costas, de preferência com a pessoa na esteira. Deixe o corpo inteiro no quadro. Grave de 8 a 15 segundos."
};

function avisar(texto, erro = false) {
  $("estado").textContent = texto;
  $("estado").classList.toggle("erro", erro);
}

// ---------- Opções (guardadas no aparelho) ----------
function opcoes() {
  const altura = Number($("altura").value);
  const esteira = Number($("esteira").value);
  return {
    vista: $("vista").value,
    alturaCm: altura >= 120 && altura <= 220 ? altura : 170,
    esteiraKmh: esteira >= 3 && esteira <= 30 ? esteira : null
  };
}
try {
  const guardado = JSON.parse(localStorage.getItem("corrida")) || {};
  if (guardado.vista) $("vista").value = guardado.vista;
  if (guardado.altura) $("altura").value = guardado.altura;
} catch {}
function guardarOpcoes() {
  try { localStorage.setItem("corrida", JSON.stringify({ vista: $("vista").value, altura: $("altura").value })); } catch {}
}
let ocupado = false;
function mostrarDica() { if (!ocupado) avisar(DICAS_POR_VISTA[$("vista").value]); }
$("vista").addEventListener("change", () => { guardarOpcoes(); mostrarDica(); });
$("altura").addEventListener("change", guardarOpcoes);
mostrarDica();

// Altura salva em Configurações > Dados pessoais (tabela perfis): vale mais que a guardada no aparelho, para o teste já
// abrir com ela. Se a pessoa mexer no campo antes de o perfil chegar, fica o que ela escreveu.
let alturaMexida = false;
$("altura").addEventListener("input", () => { alturaMexida = true; $("altura-origem").hidden = true; });
sb.auth.getSession().then(async ({ data }) => {
  if (!data.session) return;
  const r = await sb.from("perfis").select("altura_cm").eq("id", data.session.user.id).single();
  const cm = r.data?.altura_cm;
  if (alturaMexida || !(cm >= 120 && cm <= 220)) return; // sem altura salva, ou fora do que o cálculo aceita
  $("altura").value = cm;
  $("altura-origem").hidden = false;
  guardarOpcoes();
}).catch(() => {});

// ---------- MediaPipe ----------
let mediapipe; // promessa única: o modelo só é carregado uma vez
function carregarMediapipe() {
  mediapipe ??= (async () => {
    const { PoseLandmarker, FilesetResolver, DrawingUtils } = await import(`${MEDIAPIPE}/vision_bundle.mjs`);
    const arquivos = await FilesetResolver.forVisionTasks(`${MEDIAPIPE}/wasm`);
    const criar = delegate => PoseLandmarker.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: "VIDEO", numPoses: 1,
      // Confiança de acompanhamento mais alta: quando o MediaPipe duvida, ele procura o corpo de novo
      // em vez de continuar seguindo os pontos do quadro anterior (que podem ter grudado na esteira).
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.7
    });
    const detector = await criar("GPU").catch(() => criar("CPU"));
    return { detector, PoseLandmarker, DrawingUtils };
  })();
  mediapipe.catch(() => { mediapipe = undefined; }); // permite tentar de novo
  return mediapipe;
}

let relogio = 0; // o MediaPipe exige tempos sempre crescentes, mesmo entre vídeos

// Guarda só os pontos que a análise usa, em alturas da imagem; pontos pouco visíveis ficam de fora.
function extrair(pontos, razao) {
  if (!pontos) return null;
  const p = {};
  for (const [nome, indice] of Object.entries(PONTOS)) {
    const l = pontos[indice];
    if (l && (l.visibility ?? 1) >= VISIBILIDADE_MINIMA) p[nome] = { x: l.x * razao, y: l.y };
  }
  return p;
}

// Toca o vídeo devagar e passa cada quadro pelo MediaPipe, até o fim do vídeo.
// teto: velocidade máxima de reprodução; a velocidade real se ajusta ao tempo que o aparelho leva por quadro.
function lerQuadros(url, velocidade, teto, mp) {
  return new Promise((resolve, reject) => {
    const quadros = [];
    const ctx = esqueleto.getContext("2d");
    const desenho = new mp.DrawingUtils(ctx);
    const base = relogio + 1000;
    let apresentados = 0, primeiro = null, msPorQuadro = null, periodo = null, acabou = false;

    const terminar = () => {
      if (acabou) return;
      acabou = true;
      resolve({ quadros, perdidos: apresentados ? 1 - quadros.length / apresentados : 0, msPorQuadro, velocidade });
    };

    const aoQuadro = (_, meta) => {
      if (acabou) return;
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
          quadros.push({ t, p: extrair(pontos, video.videoWidth / video.videoHeight) });
          if (quadros.length % 5 === 0 && periodo) {
            // Deixa o vídeo andar só o que o aparelho aguenta: cada quadro precisa de tempo para ser analisado.
            const ideal = Math.min(teto, Math.max(0.0625, periodo * 1000 / (msPorQuadro * 2)));
            if (Math.abs(ideal - velocidade) / velocidade > 0.25) {
              velocidade = ideal;
              video.playbackRate = ideal;
            }
          }

          if (esqueleto.width !== video.videoWidth) esqueleto.width = video.videoWidth;
          if (esqueleto.height !== video.videoHeight) esqueleto.height = video.videoHeight;
          ctx.clearRect(0, 0, esqueleto.width, esqueleto.height);
          if (pontos && MOSTRAR_ESQUELETO) {
            const traco = Math.max(2, esqueleto.width / 250);
            desenho.drawConnectors(pontos, mp.PoseLandmarker.POSE_CONNECTIONS, { color: "#4cc79c", lineWidth: traco });
            desenho.drawLandmarks([27, 28, 29, 30, 31, 32].map(i => pontos[i]), { color: "#ffb020", radius: traco * 1.5 });
          }
          const andamento = Number.isFinite(video.duration) && video.duration > 0 ? ` (${Math.min(99, Math.round(t / video.duration * 100))}%)` : "";
          avisar(`Analisando com o MediaPipe: ${quadros.length} quadros${andamento}. Mantenha esta tela aberta.`);
        }
        video.requestVideoFrameCallback(aoQuadro);
      } catch (e) { acabou = true; reject(e); }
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

function ocupar(sim) {
  ocupado = sim;
  $("camera").disabled = $("arquivo").disabled = sim;
  $("vista").disabled = $("altura").disabled = $("esteira").disabled = sim;
  $("rotuloArquivo").classList.toggle("desativado", sim);
}

async function analisar(blob) {
  ocupar(true);
  fecharCamera();
  guardarVideo(blob);
  const escolhas = opcoes();
  try {
    avisar("Carregando o MediaPipe. Na primeira vez pode demorar um pouco.");
    const mp = await carregarMediapipe().catch(() => {
      throw new Error("Não foi possível carregar o MediaPipe. Verifique a internet e tente de novo.");
    });
    let leitura = await lerQuadros(urlVideo, 0.25, 0.5, mp);
    // Perdeu muitos quadros: tenta de novo com metade da velocidade que o aparelho aguentou.
    if (leitura.perdidos > 0.1) { const mais = Math.max(0.0625, leitura.velocidade / 2); leitura = await lerQuadros(urlVideo, mais, mais, mp); }
    avisar("Calculando a corrida…");
    const r = analisarCorrida(leitura.quadros, escolhas);
    if (leitura.perdidos > 0.1) r.qualidade.push(`O aparelho pulou ${numero(leitura.perdidos * 100, 0)}% dos quadros na análise; os tempos ficam menos precisos.`);
    mostrar(r);
    avisar(`Corrida analisada: ${r.passos} passos em ${numero(r.duracao, 1)} s.`);
  } catch (e) {
    console.error(e);
    avisar(e.message || "Não foi possível analisar o vídeo.", true);
  } finally {
    video.onended = video.onerror = null;
    ocupar(false);
  }
}

// ---------- Resultado na tela ----------
const ROTULOS = { bom: "Bom", atencao: "Atenção", alerta: "Alerta", info: "Info" };

function mostrar(r) {
  const v = r.velocidade;
  $("ritmo").textContent = v.ritmo ? formatarRitmo(v.ritmo) : "–";
  $("ritmoInfo").textContent = v.ritmo
    ? `${numero(v.kmh, 1)} km/h · ${v.fonte === "esteira" ? "velocidade da esteira que você informou" : "estimado pelo vídeo, com erro de uns 10%"}`
    : v.motivo;

  const linhas = [["Cadência", `${numero(r.cadencia, 0)} passos/min`], ["Tempo de contato", `${numero(r.contato * 1000, 0)} ms`]];
  if (v.passoM) linhas.push(["Comprimento do passo", `${numero(v.passoM, 2)} m`]);
  if (r.assimetria.contato !== null) linhas.push(["Diferença entre as pernas", `${numero(r.assimetria.contato, 1)}%`]);
  if (r.lateral) {
    linhas.push(["Canela no contato", `${numero(r.lateral.canela, 0)}°`], ["Pé à frente do quadril", `${numero(r.lateral.aFrente, 0)} cm`],
      ["Joelho dobrado no contato", `${numero(r.lateral.joelho, 0)}°`]);
    if (r.lateral.tronco !== null) linhas.push(["Inclinação do tronco", `${numero(r.lateral.tronco, 0)}°`]);
    if (r.lateral.oscilacao !== null) linhas.push(["Sobe e desce do quadril", `${numero(r.lateral.oscilacao, 1)} cm`]);
  }
  if (r.frontal) {
    if (r.frontal.pelve !== null) linhas.push(["Inclinação lateral da pelve", `${numero(r.frontal.pelve, 1)}°`]);
    if (r.frontal.valgo !== null) linhas.push(["Joelho para dentro", `${numero(r.frontal.valgo, 0)}°`]);
  }
  $("medidas").replaceChildren(...linhas.flatMap(([nome, valor]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = nome;
    dd.textContent = valor;
    return [dt, dd];
  }));

  $("listaAlertas").replaceChildren(...r.alertas.map(a => {
    const li = document.createElement("li"), selo = document.createElement("span"), titulo = document.createElement("strong"), texto = document.createElement("p");
    li.className = a.nivel;
    selo.className = "selo";
    selo.textContent = ROTULOS[a.nivel];
    titulo.append(selo, a.titulo);
    texto.textContent = a.texto;
    li.append(titulo, texto);
    return li;
  }));
  $("listaDicas").replaceChildren(...r.dicas.map(d => Object.assign(document.createElement("li"), { textContent: d })));
  $("qualidade").replaceChildren(...r.qualidade.map(q => Object.assign(document.createElement("p"), { textContent: "Atenção: " + q })));
  $("blocoAlertas").hidden = $("blocoDicas").hidden = false;
}

// ---------- Câmera e gravação ----------
let camera = null, gravador = null, cronometro = null, urlVideo = null;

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
    const fps = cfg.frameRate ? Math.round(cfg.frameRate) : null;
    avisar(`Câmera pronta${cfg.width ? ` (${cfg.width}×${cfg.height}${fps ? `, ${fps} fps` : ""})` : ""}. Posicione-a parada, aperte Gravar e corra pelo quadro.`
      + (fps && fps < 30 ? ` Atenção: a câmera entrega só ${fps} fps; com mais luz costuma subir.` : ""));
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
    analisar(new Blob(partes, { type: gravador.mimeType }));
  };
  gravador.start();

  const inicio = performance.now();
  $("tempo").hidden = false;
  $("gravar").textContent = "Parar e analisar";
  $("gravar").classList.add("gravando");
  $("rotuloArquivo").classList.add("desativado");
  $("arquivo").disabled = true;
  avisar("Gravando. Corra pelo quadro e aperte Parar quando terminar.");
  cronometro = setInterval(() => {
    const s = (performance.now() - inicio) / 1000;
    $("tempo").textContent = numero(s, 1) + " s";
    if (s >= DURACAO_MAXIMA && gravador.state === "recording") gravador.stop();
  }, 100);
}

function guardarVideo(blob) {
  if (urlVideo) URL.revokeObjectURL(urlVideo);
  urlVideo = URL.createObjectURL(blob);
}

$("camera").addEventListener("click", abrirCamera);
$("gravar").addEventListener("click", alternarGravacao);
$("arquivo").addEventListener("change", e => {
  const arquivo = e.target.files[0];
  e.target.value = "";
  if (arquivo) analisar(arquivo);
});
