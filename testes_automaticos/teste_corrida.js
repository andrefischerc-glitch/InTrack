// Testa a análise de corrida (corrida_calculo.js) com um corredor simulado de medidas conhecidas.
// Rodar (na raiz): node testes_automaticos/teste_corrida.js
const fs = require("fs");
const path = require("path");

const codigo = fs.readFileSync(path.join(__dirname, "..", "codigos", "testes_fisicos", "corrida", "corrida_calculo.js"), "utf8");
const { analisarCorrida, formatarRitmo } = new Function(codigo + "; return { analisarCorrida, formatarRitmo };")();

let falhas = 0;
function confere(nome, ok, detalhe = "") {
  if (!ok) falhas++;
  console.log(`${ok ? "ok    " : "ERRO  "} ${nome}${detalhe ? "  (" + detalhe + ")" : ""}`);
}
const perto = (v, esperado, tol) => v !== null && Math.abs(v - esperado) <= tol;
const tem = (r, id, nivel) => r.alertas.some(a => a.id === id && (!nivel || a.nivel === nivel));

// ---------- Corredor simulado ----------
// Medidas em alturas da imagem. H = altura do corpo; o chão fica em y = G.
function corredor({
  // canelaContato: graus da canela à frente da vertical no contato
  fps = 60, duracao = 8, cadencia = 170, contatoE = 0.4, contatoD = 0.4, // contato: fração do ciclo da perna no chão
  sentido = 1, velocidadeMs = 3, esteira = false, alturaM = 1.7, adiante = 0.04, // adiante: onde o pé pousa à frente do quadril, em H
  inclinacao = 8, sobeDesce = 0.05, canelaContato = null, pisada = "calcanhar", vista = "lateral",
  joelhoDentro = 0, pelveGraus = 0, ruido = 0.003
} = {}) {
  const H = 0.6, G = 0.9, L1 = 0.245 * H, L2 = 0.246 * H;
  const f = cadencia / 2 / 60;          // ciclos por segundo de cada perna
  const T = 1 / f;
  const v = velocidadeMs * H / alturaM; // unidades de imagem por segundo
  let semente = 12345;
  const r = () => { semente = (semente * 1664525 + 1013904223) % 4294967296; return (semente / 4294967296 - 0.5) * 2 * ruido * H; };
  const quadros = [];

  for (let i = 0; i < fps * duracao; i++) {
    const t = i / fps;
    const hx = 0.2 + (esteira ? 0 : sentido * v * t) + 3;
    const hy = G - 0.52 * H + sobeDesce * H / 2 * Math.cos(2 * Math.PI * 2 * f * t);
    const largura = vista === "frontal" ? 0.16 * H : 0;
    const dyPelve = 0.16 * H * Math.tan(pelveGraus / 2 * Math.PI / 180); // diferença de altura entre os quadris
    const quadris = {
      E: { x: hx - largura / 2, y: hy - dyPelve / 2 * Math.cos(2 * Math.PI * 2 * f * t) },
      D: { x: hx + largura / 2, y: hy + dyPelve / 2 * Math.cos(2 * Math.PI * 2 * f * t) }
    };
    const ombro = { x: hx + sentido * Math.sin(inclinacao * Math.PI / 180) * 0.3 * H * (vista === "frontal" ? 0 : 1), y: hy - 0.3 * H * Math.cos(inclinacao * Math.PI / 180) };
    const p = {
      nariz: { x: ombro.x + sentido * 0.03 * H * (vista === "frontal" ? 0 : 1), y: ombro.y - 0.105 * H },
      ombroE: { x: ombro.x - largura / 2, y: ombro.y }, ombroD: { x: ombro.x + largura / 2, y: ombro.y },
      quadrilE: quadris.E, quadrilD: quadris.D
    };

    for (const [lado, desloc, contatoFracao] of [["E", 0, contatoE], ["D", 0.5, contatoD]]) {
      const fase = (((t * f + desloc) % 1) + 1) % 1;
      const quadril = quadris[lado];
      const apoio = fase < contatoFracao;
      const comprimentoApoio = v * contatoFracao * T; // o pé parado no chão anda para trás, em relação ao quadril, na velocidade do corredor
      const a0 = adiante * H, b0 = Math.max(0.01, comprimentoApoio - a0);
      let relX, levanta = 0;
      if (apoio) relX = sentido * (a0 - (a0 + b0) * fase / contatoFracao);
      else {
        const u = (fase - contatoFracao) / (1 - contatoFracao);
        relX = sentido * (-b0 + (a0 + b0) * (u * u * (3 - 2 * u)));
        levanta = 0.18 * H * Math.sin(Math.PI * u);
      }
      if (vista === "frontal") relX = 0;
      let tornozelo = { x: quadril.x + relX, y: G - 0.04 * H - levanta };
      // A perna não estica: se o tornozelo ficaria longe demais do quadril (fim do apoio), ele sobe até onde a perna alcança.
      // É o calcanhar descolando do chão; a ponta do pé continua apoiada onde estava.
      const tornozeloNoChao = tornozelo;
      const alcance = L1 + L2 - 1e-4, distQuadril = Math.hypot(tornozelo.x - quadril.x, tornozelo.y - quadril.y);
      if (distQuadril > alcance) tornozelo = {
        x: quadril.x + (tornozelo.x - quadril.x) * alcance / distQuadril,
        y: quadril.y + (tornozelo.y - quadril.y) * alcance / distQuadril
      };
      // Joelho: interseção de dois círculos, dobrado para a frente (ou, de frente, para fora/dentro).
      const dx = tornozelo.x - quadril.x, dy = tornozelo.y - quadril.y;
      const d = Math.min(Math.hypot(dx, dy), alcance);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const bx = quadril.x + a * dx / Math.hypot(dx, dy), by = quadril.y + a * dy / Math.hypot(dx, dy);
      let joelho;
      if (vista === "frontal") {
        const paraDentro = Math.sign(hx - quadril.x) * joelhoDentro * H;
        joelho = { x: (quadril.x + tornozelo.x) / 2 + paraDentro, y: (quadril.y + tornozelo.y) / 2 };
      } else if (apoio && canelaContato !== null) {
        const c = canelaContato * (1 - fase / contatoFracao) * Math.PI / 180;
        joelho = { x: tornozelo.x - sentido * L2 * Math.sin(c), y: tornozelo.y - L2 * Math.cos(c) };
      } else {
        const px = -dy / Math.hypot(dx, dy), py = dx / Math.hypot(dx, dy);
        const lado1 = Math.sign(px) === sentido ? 1 : -1;
        joelho = { x: bx + lado1 * px * h, y: by + lado1 * py * h };
      }
      // Pé: calcanhar e dedo. Nos primeiros 20% do apoio, a pisada define qual toca primeiro.
      const inicio = apoio && fase / contatoFracao < 0.2;
      const baixo = tornozeloNoChao.y + 0.04 * H, baixoCalcanhar = tornozelo.y + 0.04 * H;
      let alturaCalc = 0.02 * H, alturaDedo = 0.02 * H;
      if (apoio) { alturaCalc = inicio && pisada === "calcanhar" ? 0 : inicio && pisada === "antepe" ? 0.04 * H : 0; alturaDedo = inicio && pisada === "calcanhar" ? 0.04 * H : 0; }
      const sentidoPe = vista === "frontal" ? 0.3 : sentido;
      p["tornozelo" + lado] = tornozelo;
      p["joelho" + lado] = joelho;
      p["calcanhar" + lado] = { x: tornozelo.x - sentidoPe * 0.05 * H, y: baixoCalcanhar - alturaCalc };
      p["dedo" + lado] = { x: tornozeloNoChao.x + sentidoPe * 0.10 * H, y: baixo - alturaDedo };
    }
    for (const k of Object.keys(p)) p[k] = { x: p[k].x + r(), y: p[k].y + r() };
    quadros.push({ t, p });
  }
  return quadros;
}

// ---------- Casos ----------
{
  console.log("\nCorrida lateral, para a direita, 170 passos/min, 3 m/s");
  const r = analisarCorrida(corredor(), { alturaCm: 170 });
  confere("sentido para a direita", r.sentido === 1);
  confere("cadência ≈ 170", perto(r.cadencia, 170, 4), r.cadencia.toFixed(1));
  confere("contato ≈ 283 ms (±1 quadro)", perto(r.contato * 1000, 282, 20), (r.contato * 1000).toFixed(0) + " ms");
  confere("muitos passos encontrados", r.passos >= 20, String(r.passos));
  confere("velocidade ≈ 3 m/s", perto(r.velocidade.ms, 3, 0.2), r.velocidade.ms?.toFixed(2));
  confere("ritmo ≈ 5:33 /km", r.velocidade.ritmo && Math.abs(r.velocidade.ritmo - 333) < 20, r.velocidade.ritmo && formatarRitmo(r.velocidade.ritmo));
  confere("comprimento do passo ≈ 1,06 m", perto(r.velocidade.passoM, 1.06, 0.08), r.velocidade.passoM?.toFixed(2));
  confere("pisada de calcanhar", r.lateral.pisada.dominante === "calcanhar", `${r.lateral.pisada.calcanhar.toFixed(0)}%`);
  confere("tronco ≈ 8°", perto(r.lateral.tronco, 8, 2), r.lateral.tronco.toFixed(1));
  confere("sobe e desce ≈ 8,5 cm", perto(r.lateral.oscilacao, 8.5, 2.5), r.lateral.oscilacao.toFixed(1));
  confere("canela sem alerta", !tem(r, "canela", "alerta") && !tem(r, "canela", "atencao"), r.lateral.canela.toFixed(1) + "°");
  confere("joelho dobrado no contato", r.lateral.joelho > 10 && r.lateral.joelho < 60, r.lateral.joelho.toFixed(1) + "°");
  confere("cadência boa", tem(r, "cadencia", "bom"));
  confere("pernas simétricas", r.assimetria.contato !== null && r.assimetria.contato < 6, r.assimetria.contato?.toFixed(1) + "%");
  confere("tem dicas", r.dicas.length >= 2);
}
{
  console.log("\nCorrida para a esquerda");
  const r = analisarCorrida(corredor({ sentido: -1 }), { alturaCm: 170 });
  confere("sentido para a esquerda", r.sentido === -1);
  confere("velocidade ≈ 3 m/s", perto(r.velocidade.ms, 3, 0.2), r.velocidade.ms?.toFixed(2));
  confere("cadência ≈ 170", perto(r.cadencia, 170, 4), r.cadencia.toFixed(1));
  confere("tronco ≈ 8°", perto(r.lateral.tronco, 8, 2), r.lateral.tronco.toFixed(1));
}
{
  console.log("\nPessoa mais alta (1,90 m) correndo à mesma velocidade, informada corretamente");
  const r = analisarCorrida(corredor({ alturaM: 1.9 }), { alturaCm: 190 });
  confere("velocidade ≈ 3 m/s", perto(r.velocidade.ms, 3, 0.2), r.velocidade.ms?.toFixed(2));
}
{
  console.log("\nVídeo de 30 quadros por segundo");
  const r = analisarCorrida(corredor({ fps: 30 }), { alturaCm: 170 });
  confere("cadência ≈ 170", perto(r.cadencia, 170, 6), r.cadencia.toFixed(1));
  confere("avisa a baixa taxa de quadros", r.qualidade.some(q => /quadros por segundo/.test(q)) === false); // 30 fps é aceitável; o aviso é só abaixo disso
  confere("velocidade ≈ 3 m/s", perto(r.velocidade.ms, 3, 0.25), r.velocidade.ms?.toFixed(2));
}
{
  console.log("\nPisada longa, cadência baixa, perna esquerda mais rápida no chão");
  const r = analisarCorrida(corredor({ cadencia: 150, adiante: 0.14, canelaContato: 20, contatoE: 0.36, contatoD: 0.44 }), { alturaCm: 170 });
  confere("cadência ≈ 150", perto(r.cadencia, 150, 4), r.cadencia.toFixed(1));
  confere("alerta de cadência", tem(r, "cadencia", "alerta"));
  confere("alerta de pisada à frente", tem(r, "canela", "alerta"), r.lateral.canela.toFixed(1) + "° / " + r.lateral.aFrente.toFixed(0) + " cm");
  confere("alerta de assimetria", tem(r, "assimetria", "alerta"), r.assimetria.contato?.toFixed(1) + "%");
  confere("dica para subir a cadência", r.dicas.some(d => /cadência/.test(d)));
  confere("alertas vêm antes dos itens bons", r.alertas[0].nivel === "alerta");
}
{
  console.log("\nPisada de antepé");
  const r = analisarCorrida(corredor({ pisada: "antepe" }), { alturaCm: 170 });
  confere("pisada de antepé", r.lateral.pisada.dominante === "antepe", `${r.lateral.pisada.antepe.toFixed(0)}%`);
}
{
  console.log("\nEsteira (corredor parado no quadro)");
  const quadros = corredor({ esteira: true, velocidadeMs: 2.78 });
  const sem = analisarCorrida(quadros, { alturaCm: 170 });
  confere("sem velocidade da esteira, não inventa o ritmo", sem.velocidade.ms === null && /esteira/.test(sem.velocidade.motivo));
  const com = analisarCorrida(quadros, { alturaCm: 170, esteiraKmh: 10 });
  confere("com 10 km/h, ritmo 6:00 /km", com.velocidade.fonte === "esteira" && formatarRitmo(com.velocidade.ritmo) === "6:00", formatarRitmo(com.velocidade.ritmo));
  confere("cadência continua certa", perto(com.cadencia, 170, 4), com.cadencia.toFixed(1));
}
{
  console.log("\nVista frontal, joelhos alinhados e pelve estável");
  const r = analisarCorrida(corredor({ vista: "frontal", joelhoDentro: 0.01, pelveGraus: 5, esteira: true }), { alturaCm: 170, vista: "frontal", esteiraKmh: 10.8 });
  confere("pelve ≈ 5°", perto(r.frontal.pelve, 5, 2), r.frontal.pelve.toFixed(1));
  confere("sem alerta de joelho nem de pelve", !tem(r, "valgo", "alerta") && !tem(r, "valgo", "atencao") && !tem(r, "pelve", "alerta") && !tem(r, "pelve", "atencao"), `joelho ${r.frontal.valgo.toFixed(1)}°`);
  confere("pés sob os quadris", r.frontal.largura > 0.3, r.frontal.largura.toFixed(2));
  confere("ritmo da esteira (10,8 km/h = 5:33)", formatarRitmo(r.velocidade.ritmo) === "5:33", formatarRitmo(r.velocidade.ritmo));
}
{
  console.log("\nVista frontal, joelhos para dentro e pelve caindo");
  const r = analisarCorrida(corredor({ vista: "frontal", joelhoDentro: 0.04, pelveGraus: 16, esteira: true }), { alturaCm: 170, vista: "frontal" });
  confere("alerta de joelho para dentro", tem(r, "valgo", "alerta"), r.frontal.valgo.toFixed(1) + "°");
  confere("alerta de pelve", tem(r, "pelve", "alerta"), r.frontal.pelve.toFixed(1) + "°");
  confere("sem esteira, explica que falta a velocidade", r.velocidade.ms === null && /esteira/.test(r.velocidade.motivo));
  confere("dica de glúteo", r.dicas.some(d => /glúteo/.test(d)));
}
{
  console.log("\nVídeo limpo: a limpeza das pernas não joga nada fora");
  const lado = analisarCorrida(corredor(), { alturaCm: 170 });
  confere("de lado, quase nada descartado", lado.pernasDescartadas < 0.02, (lado.pernasDescartadas * 100).toFixed(1) + "%");
  const frente = analisarCorrida(corredor({ vista: "frontal", esteira: true }), { alturaCm: 170, vista: "frontal", esteiraKmh: 10 });
  confere("de frente, quase nada descartado", frente.pernasDescartadas < 0.02, (frente.pernasDescartadas * 100).toFixed(1) + "%");
}
{
  console.log("\nEsteira: o MediaPipe confunde a perna da esteira com a do corredor");
  // Em 3 de cada 10 quadros (em blocos), o tornozelo e o pé esquerdos "grudam" num ponto fixo no chão, atrás do corredor.
  const quadros = corredor({ esteira: true, velocidadeMs: 2.78 }).map((q, i) => {
    if (i % 40 >= 12) return q;
    const p = { ...q.p }, pe = { x: p.quadrilE.x - 0.2, y: 0.9 };
    p.tornozeloE = pe;
    p.calcanharE = { x: pe.x - 0.02, y: pe.y + 0.02 };
    p.dedoE = { x: pe.x + 0.05, y: pe.y + 0.02 };
    return { t: q.t, p };
  });
  const r = analisarCorrida(quadros, { alturaCm: 170, esteiraKmh: 10 });
  confere("pernas erradas descartadas", r.pernasDescartadas > 0.1 && r.pernasDescartadas < 0.2, (r.pernasDescartadas * 100).toFixed(1) + "%");
  confere("cadência continua ≈ 170", perto(r.cadencia, 170, 5), r.cadencia.toFixed(1));
  confere("contato continua ≈ 283 ms", perto(r.contato * 1000, 282, 30), (r.contato * 1000).toFixed(0) + " ms");
  confere("pernas continuam simétricas", r.assimetria.contato !== null && r.assimetria.contato < 6, r.assimetria.contato?.toFixed(1) + "%");
  confere("avisa que confundiu a perna", r.qualidade.some(q => /esteira/.test(q)));
}
{
  console.log("\nCasos com problema");
  const falha = (nome, f, trecho) => {
    try { f(); confere(nome, false, "não deu erro"); }
    catch (e) { confere(nome, trecho.test(e.message), e.message.slice(0, 60)); }
  };
  falha("vídeo curto", () => analisarCorrida(corredor({ duracao: 2 })), /curto/);
  falha("corpo não detectado", () => analisarCorrida(corredor().map(q => ({ t: q.t, p: null }))), /não foi detectado/);
  falha("sem os pés visíveis", () => analisarCorrida(corredor().map(q => { const p = { ...q.p }; for (const k of Object.keys(p)) if (/calcanhar|dedo/.test(k)) delete p[k]; return { t: q.t, p }; })), /Poucos passos|pisada|passos/);
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
