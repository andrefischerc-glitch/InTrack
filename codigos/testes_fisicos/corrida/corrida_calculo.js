// ---------- Análise de corrida ----------
// Recebe os pontos do corpo quadro a quadro (MediaPipe) e devolve medidas, pontos de atenção e dicas.
// Não mexe na página: o teste (testes_automaticos/teste_corrida.js) roda este arquivo no Node.
//
// quadros: [{ t: segundos, p: null | { quadrilE: {x, y}, quadrilD: {...}, ... } }]
// x e y em "alturas da imagem" (x já multiplicado por largura/altura; y: 0 = topo, 1 = base).
// Pontos com baixa visibilidade ficam de fora de p.
//
// Os limites abaixo são referências aproximadas de estudos de corrida. Uma câmera comum não
// substitui a avaliação de um profissional, então tudo aqui é estimativa e nada é diagnóstico.

const NOMES_PONTOS = [
  "nariz", "ombroE", "ombroD", "quadrilE", "quadrilD", "joelhoE", "joelhoD",
  "tornozeloE", "tornozeloD", "calcanharE", "calcanharD", "dedoE", "dedoD"
];
const FATOR_NARIZ_TORNOZELO = 0.885; // distância do nariz ao tornozelo, em fração da altura da pessoa

const LIMITES = {
  cadencia: { alertaAbaixo: 155, atencaoAbaixo: 165, atencaoAcima: 195 },  // passos por minuto
  canela: { atencaoAcima: 10, alertaAcima: 15 },           // graus de canela à frente da vertical no contato
  joelhoNoContato: { alertaAbaixo: 5, atencaoAbaixo: 10 }, // graus de flexão do joelho
  oscilacao: { atencaoAcima: 8, alertaAcima: 11 },         // cm de sobe e desce do quadril a cada passo
  tronco: { atrasAbaixo: -2, atencaoAcima: 15, alertaAcima: 22 }, // graus; positivo = inclinado para a frente
  assimetriaContato: { atencaoAcima: 6, alertaAcima: 10 }, // % de diferença entre as pernas
  assimetriaPasso: { atencaoAcima: 4, alertaAcima: 7 },    // %
  pelve: { atencaoAcima: 8, alertaAcima: 12 },             // graus de inclinação lateral da pelve
  valgo: { atencaoAcima: 8, alertaAcima: 12 },             // graus de joelho para dentro
  largura: { atencaoAbaixo: 0.2, alertaAbaixo: 0 }         // distância lateral do pé até o centro, em larguras de quadril
};

const nivelAcima = (v, { atencaoAcima, alertaAcima }) => v >= alertaAcima ? "alerta" : v >= atencaoAcima ? "atencao" : "bom";
const nivelAbaixo = (v, { atencaoAbaixo, alertaAbaixo }) => v <= alertaAbaixo ? "alerta" : v <= atencaoAbaixo ? "atencao" : "bom";

// ---------- Ferramentas numéricas ----------
const ordenar = lista => lista.filter(Number.isFinite).sort((a, b) => a - b);
function mediana(lista) {
  const v = ordenar(lista);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
function percentil(lista, p) {
  const v = ordenar(lista);
  return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null;
}
const graus = rad => rad * 180 / Math.PI;

// Ângulo interno em b, no triângulo a-b-c, em graus.
function anguloEm(a, b, c) {
  const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - b.x, vy = c.y - b.y;
  const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
  return graus(Math.acos(Math.min(1, Math.max(-1, cos))));
}

// Preenche buracos curtos (até maxLacuna quadros) por interpolação.
function preencher(serie, maxLacuna) {
  const s = serie.slice();
  let i = 0;
  while (i < s.length) {
    if (s[i] !== null) { i++; continue; }
    let j = i;
    while (j < s.length && s[j] === null) j++;
    if (i > 0 && j < s.length && j - i <= maxLacuna)
      for (let k = i; k < j; k++) s[k] = s[i - 1] + (s[j] - s[i - 1]) * (k - i + 1) / (j - i + 1);
    i = j;
  }
  return s;
}

// Média móvel centrada; ignora buracos.
function suavizar(serie, janela) {
  const r = Math.floor(janela / 2);
  return serie.map((v, i) => {
    if (v === null) return null;
    let soma = 0, n = 0;
    for (let k = Math.max(0, i - r); k <= Math.min(serie.length - 1, i + r); k++)
      if (serie[k] !== null) { soma += serie[k]; n++; }
    return soma / n;
  });
}

// Reta que melhor passa pelos pontos (t, v): inclinação e quanto ela explica os dados (r2).
function regressao(ts, vs) {
  const n = ts.length;
  const mt = ts.reduce((a, b) => a + b, 0) / n, mv = vs.reduce((a, b) => a + b, 0) / n;
  let stv = 0, stt = 0, svv = 0;
  for (let i = 0; i < n; i++) { stv += (ts[i] - mt) * (vs[i] - mv); stt += (ts[i] - mt) ** 2; svv += (vs[i] - mv) ** 2; }
  return { inclinacao: stv / stt, r2: svv ? stv * stv / (stt * svv) : 0 };
}

const formatarRitmo = segundosPorKm => {
  const total = Math.round(segundosPorKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

// ---------- Limpeza das pernas ----------
// O MediaPipe às vezes "gruda" o joelho, o tornozelo ou o pé em outra coisa (a perna da esteira, um banco,
// a sombra). Nesses quadros a perna fica com um tamanho impossível. Aqui comparamos coxa, canela e pé com o
// tamanho típico deles no próprio vídeo e jogamos fora os pontos que não batem; os buracos curtos são
// preenchidos depois, e os longos ficam de fora da análise.
const LIMPEZA = {
  maior: 1.3,        // segmento mais de 30% maior que o típico: ponto em outro lugar
  menor: 0.6,        // de lado, as pernas ficam no plano da imagem e quase não encurtam
  menorFrontal: 0.3, // de frente, a canela encurta muito quando o pé vai para trás
  pe: 2.2            // calcanhar ou dedo longe demais do tornozelo (o calcanhar descola no fim do apoio)
};

function limparPernas(quadros, frontal) {
  const dist = (a, b) => a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;
  const tipico = (de, ate) => mediana(quadros.flatMap(q => ["E", "D"].map(l => dist(q.p?.[de + l], q.p?.[ate + l]))));
  const ref = {
    coxa: tipico("quadril", "joelho"),
    canela: tipico("joelho", "tornozelo"),
    calcanhar: tipico("tornozelo", "calcanhar"),
    dedo: tipico("tornozelo", "dedo")
  };
  const menor = frontal ? LIMPEZA.menorFrontal : LIMPEZA.menor;
  const foraDoTamanho = (d, r, min = menor, max = LIMPEZA.maior) => d !== null && r && (d > r * max || d < r * min);

  let pernas = 0, descartadas = 0;
  const limpos = quadros.map(q => {
    if (!q.p) return q;
    const p = { ...q.p };
    for (const l of ["E", "D"]) {
      if (!p["tornozelo" + l] && !p["joelho" + l]) continue;
      pernas++;
      let ruim = false;
      if (foraDoTamanho(dist(p["quadril" + l], p["joelho" + l]), ref.coxa)) {
        for (const nome of ["joelho", "tornozelo", "calcanhar", "dedo"]) delete p[nome + l];
        ruim = true;
      } else if (foraDoTamanho(dist(p["joelho" + l], p["tornozelo" + l]), ref.canela)) {
        for (const nome of ["tornozelo", "calcanhar", "dedo"]) delete p[nome + l];
        ruim = true;
      }
      for (const nome of ["calcanhar", "dedo"])
        if (foraDoTamanho(dist(p["tornozelo" + l], p[nome + l]), ref[nome], 0, LIMPEZA.pe)) { delete p[nome + l]; ruim = true; }
      if (ruim) descartadas++;
    }
    return { t: q.t, p };
  });
  return { quadros: limpos, descartadas: pernas ? descartadas / pernas : 0 };
}

// ---------- Análise ----------
function analisarCorrida(quadrosBrutos, { alturaCm = 170, vista = "lateral", esteiraKmh = null } = {}) {
  const limpeza = limparPernas(quadrosBrutos, vista === "frontal");
  const quadros = limpeza.quadros;
  const n = quadros.length;
  if (n < 30) throw new Error("Vídeo curto demais. Grave pelo menos 5 segundos de corrida.");
  const t = quadros.map(q => q.t);
  const duracao = t[n - 1] - t[0];
  if (duracao < 4) throw new Error("Vídeo curto demais. Grave pelo menos 5 segundos de corrida.");
  const fps = (n - 1) / duracao;
  const janela = fps >= 45 ? 3 : 1; // o MediaPipe já alisa os pontos; mais que isso apaga o instante do contato
  const alturaM = alturaCm / 100;
  const frontal = vista === "frontal";

  // Séries de cada ponto: buracos curtos preenchidos e um leve alisamento contra tremor.
  const S = {};
  for (const nome of NOMES_PONTOS) {
    S[nome] = {};
    for (const eixo of ["x", "y"])
      S[nome][eixo] = suavizar(preencher(quadros.map(q => q.p?.[nome]?.[eixo] ?? null), Math.round(fps * 0.15)), janela);
  }
  const P = (nome, i) => {
    const x = S[nome].x[i], y = S[nome].y[i];
    return x === null || y === null ? null : { x, y };
  };
  const meio = (a, b) => a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null;

  const completos = [...Array(n).keys()].filter(i =>
    ["quadrilE", "quadrilD", "tornozeloE", "tornozeloD"].every(nome => P(nome, i))).length;
  if (completos < n * 0.6)
    throw new Error("O corpo não foi detectado na maior parte do vídeo. Deixe a pessoa inteira no quadro, com boa luz.");

  // Escala: a altura informada vira metros. Usa o 90º percentil da distância nariz-tornozelo (momentos mais "em pé").
  const comprimentos = [];
  for (let i = 0; i < n; i++) {
    const nariz = P("nariz", i), pes = meio(P("tornozeloE", i), P("tornozeloD", i));
    if (nariz && pes) comprimentos.push(Math.hypot(nariz.x - pes.x, nariz.y - pes.y));
  }
  if (comprimentos.length < n * 0.5)
    throw new Error("A cabeça e os pés precisam aparecer no vídeo para estimar o tamanho da pessoa.");
  const alturaImg = percentil(comprimentos, 0.9) / FATOR_NARIZ_TORNOZELO;
  const cmPorUnidade = alturaCm / alturaImg;

  // Sentido da corrida (vista lateral): para onde os dedos apontam em relação ao calcanhar.
  let sentido = 1;
  if (!frontal) {
    const d = [];
    for (let i = 0; i < n; i++) for (const lado of ["E", "D"]) {
      const c = P("calcanhar" + lado, i), f = P("dedo" + lado, i);
      if (c && f) d.push(f.x - c.x);
    }
    sentido = Math.sign(mediana(d)) || 1;
  }

  // ---------- Apoios (momentos com o pé no chão) ----------
  function apoios(lado) {
    const base = [...Array(n).keys()].map(i => {
      const ys = [P("calcanhar" + lado, i), P("dedo" + lado, i)].filter(Boolean).map(p => p.y);
      return ys.length ? Math.max(...ys) : null;
    });
    const raio = Math.max(2, Math.round(fps * 0.5));
    const tolerancia = 0.03 * alturaImg;
    const noChao = base.map((v, i) => {
      if (v === null) return false;
      let chao = -Infinity;
      for (let k = Math.max(0, i - raio); k <= Math.min(n - 1, i + raio); k++) if (base[k] !== null && base[k] > chao) chao = base[k];
      return v >= chao - tolerancia;
    });
    for (let i = 1; i < n - 1; i++) if (!noChao[i] && noChao[i - 1] && noChao[i + 1]) noChao[i] = true; // falha de 1 quadro
    const lista = [];
    for (let i = 0; i < n;) {
      if (!noChao[i]) { i++; continue; }
      let j = i;
      while (j + 1 < n && noChao[j + 1]) j++;
      const contato = (j - i + 1) / fps;
      // Apoio colado num trecho sem o pé (perna descartada ou fora do quadro) pode estar cortado: fica de fora.
      const inteiro = i > 0 && j < n - 1 && base[i - 1] !== null && base[j + 1] !== null;
      if (inteiro && contato >= 0.08 && contato <= 0.7) lista.push({ lado, i0: i, i1: j, contato });
      i = j + 1;
    }
    // Dois apoios muito próximos na mesma perna são o mesmo apoio quebrado: fica o mais longo.
    const unicos = [];
    for (const ev of lista) {
      const ant = unicos[unicos.length - 1];
      if (ant && t[ev.i0] - t[ant.i0] < 0.3) { if (ev.contato > ant.contato) unicos[unicos.length - 1] = ev; }
      else unicos.push(ev);
    }
    return unicos;
  }
  const eventos = [...apoios("E"), ...apoios("D")].sort((a, b) => a.i0 - b.i0);

  const intervalos = [], intervalosPorTipo = { ED: [], DE: [] };
  for (let k = 1; k < eventos.length; k++) {
    const a = eventos[k - 1], b = eventos[k];
    const dt = t[b.i0] - t[a.i0];
    if (a.lado !== b.lado && dt >= 0.2 && dt <= 0.65) { intervalos.push(dt); intervalosPorTipo[a.lado + b.lado].push(dt); }
  }
  if (eventos.length < 6 || intervalos.length < 4)
    throw new Error("Poucos passos encontrados. Grave pelo menos 10 passos com o corpo inteiro e os pés visíveis, de lado e com a câmera parada.");

  // Média dos intervalos típicos (não só a mediana), para a resolução do quadro não viciar a cadência.
  const refPasso = mediana(intervalos);
  const tempoPasso = intervalos.filter(x => Math.abs(x - refPasso) <= 0.25 * refPasso).reduce((a, b, _, v) => a + b / v.length, 0);
  const cadencia = 60 / tempoPasso;
  const porLado = lado => eventos.filter(e => e.lado === lado);
  const medianaPorLado = (lado, fn) => mediana(porLado(lado).map(fn));
  const contatoPorLado = { E: medianaPorLado("E", e => e.contato), D: medianaPorLado("D", e => e.contato) };
  const contato = mediana(eventos.map(e => e.contato));

  const diferenca = (a, b) => a === null || b === null ? null : Math.abs(a - b) / ((a + b) / 2) * 100;
  const assimetria = {
    contato: porLado("E").length >= 3 && porLado("D").length >= 3 ? diferenca(contatoPorLado.E, contatoPorLado.D) : null,
    passo: intervalosPorTipo.ED.length >= 3 && intervalosPorTipo.DE.length >= 3
      ? diferenca(mediana(intervalosPorTipo.ED), mediana(intervalosPorTipo.DE)) : null
  };

  const resultado = { vista, duracao, fps, passos: eventos.length, sentido, alturaCm, cmPorUnidade, cadencia, tempoPasso, contato, contatoPorLado, assimetria, lateral: null, frontal: null };

  // ---------- Vista lateral ----------
  if (!frontal) {
    const detalhes = eventos.map(ev => {
      const l = ev.lado, i = ev.i0;
      // Mede nos dois primeiros quadros do apoio e tira a média, para um quadro ruim não decidir sozinho.
      const medidas = [];
      for (let k = i; k <= Math.min(ev.i1, i + 1); k++) {
        const quadril = P("quadril" + l, k), joelho = P("joelho" + l, k), tornozelo = P("tornozelo" + l, k);
        const centro = meio(P("quadrilE", k), P("quadrilD", k));
        if (!quadril || !joelho || !tornozelo || !centro) continue;
        medidas.push({
          canela: graus(Math.atan2(sentido * (tornozelo.x - joelho.x), tornozelo.y - joelho.y)),
          aFrente: sentido * (tornozelo.x - centro.x) * cmPorUnidade,
          flexao: 180 - anguloEm(quadril, joelho, tornozelo)
        });
      }
      if (!medidas.length) return null;
      const tira = campo => medidas.reduce((a, m) => a + m[campo] / medidas.length, 0);
      const canela = tira("canela"), aFrente = tira("aFrente"), flexao = tira("flexao");
      // Inclinação do pé no primeiro instante do apoio: calcanhar mais baixo que o dedo = pisada de calcanhar.
      const angulosPe = [];
      for (let k = i; k <= Math.min(ev.i1, i + 2); k++) {
        const c = P("calcanhar" + l, k), f = P("dedo" + l, k);
        if (c && f) angulosPe.push(graus(Math.atan2(c.y - f.y, Math.max(1e-6, Math.abs(f.x - c.x)))));
      }
      const pe = mediana(angulosPe);
      const tipo = pe === null ? null : pe >= 6 ? "calcanhar" : pe <= -4 ? "antepe" : "medio";
      return { lado: l, canela, aFrente, flexao, tipo };
    }).filter(Boolean);
    if (detalhes.length < 4) throw new Error("Não foi possível medir a pisada. Confira se os pés e os joelhos aparecem durante toda a corrida.");

    const tipos = detalhes.map(d => d.tipo).filter(Boolean);
    const parte = tipo => tipos.length ? tipos.filter(x => x === tipo).length / tipos.length * 100 : 0;
    const dominante = ["calcanhar", "medio", "antepe"].sort((a, b) => parte(b) - parte(a))[0];

    // Inclinação do tronco: do quadril aos ombros, em relação à vertical.
    const tronco = [];
    for (let i = 0; i < n; i++) {
      const q = meio(P("quadrilE", i), P("quadrilD", i)), o = meio(P("ombroE", i), P("ombroD", i));
      if (q && o) tronco.push(graus(Math.atan2(sentido * (o.x - q.x), q.y - o.y)));
    }

    // Sobe e desce do quadril, sem a tendência lenta (câmera ou chão inclinado), medido em cada passo.
    const quadrilY = [...Array(n).keys()].map(i => meio(P("quadrilE", i), P("quadrilD", i))?.y ?? null);
    const lenta = suavizar(preencher(quadrilY, 5), (Math.round(fps * 1.2) | 1));
    const sobeDesce = [];
    for (let k = 1; k < eventos.length; k++) {
      const a = eventos[k - 1], b = eventos[k];
      if (a.lado === b.lado || t[b.i0] - t[a.i0] > 0.65) continue;
      const v = [];
      for (let i = a.i0; i <= b.i0; i++) if (quadrilY[i] !== null && lenta[i] !== null) v.push(quadrilY[i] - lenta[i]);
      if (v.length >= 3) sobeDesce.push((Math.max(...v) - Math.min(...v)) * cmPorUnidade);
    }

    const porPerna = campo => ({
      E: mediana(detalhes.filter(d => d.lado === "E").map(d => d[campo])),
      D: mediana(detalhes.filter(d => d.lado === "D").map(d => d[campo]))
    });
    resultado.lateral = {
      canela: mediana(detalhes.map(d => d.canela)),
      aFrente: mediana(detalhes.map(d => d.aFrente)),
      joelho: mediana(detalhes.map(d => d.flexao)),
      joelhoPorPerna: porPerna("flexao"),
      canelaPorPerna: porPerna("canela"),
      pisada: { dominante, calcanhar: parte("calcanhar"), medio: parte("medio"), antepe: parte("antepe") },
      tronco: mediana(tronco),
      oscilacao: mediana(sobeDesce)
    };
  }

  // ---------- Vista frontal ----------
  if (frontal) {
    // Inclinação da linha entre os quadris; amplitude em cada passo.
    const linha = [...Array(n).keys()].map(i => {
      const e = P("quadrilE", i), d = P("quadrilD", i);
      if (!e || !d) return null;
      const [esq, dir] = e.x <= d.x ? [e, d] : [d, e]; // o lado da imagem depende de a pessoa estar de frente ou de costas
      return graus(Math.atan2(dir.y - esq.y, dir.x - esq.x));
    });
    const linhaLisa = suavizar(preencher(linha, 3), Math.max(1, Math.round(fps * 0.1)) | 1);
    const amplitudes = [];
    for (let k = 1; k < eventos.length; k++) {
      const a = eventos[k - 1], b = eventos[k];
      if (a.lado === b.lado || t[b.i0] - t[a.i0] > 0.65) continue;
      const v = linhaLisa.slice(a.i0, b.i0 + 1).filter(x => x !== null);
      if (v.length >= 3) amplitudes.push(Math.max(...v) - Math.min(...v));
    }

    const detalhes = eventos.map(ev => {
      const l = ev.lado, meioApoio = ev.i0 + Math.round((ev.i1 - ev.i0) / 2);
      const quadril = P("quadril" + l, meioApoio), joelho = P("joelho" + l, meioApoio), tornozelo = P("tornozelo" + l, meioApoio);
      const eQ = P("quadrilE", meioApoio), dQ = P("quadrilD", meioApoio);
      if (!quadril || !joelho || !tornozelo || !eQ || !dQ) return null;
      const centroX = (eQ.x + dQ.x) / 2, larguraQuadril = Math.abs(dQ.x - eQ.x);
      if (larguraQuadril < 1e-4 || tornozelo.y <= quadril.y) return null;
      // Joelho para dentro: desvio do joelho em relação à reta quadril-tornozelo, na direção do centro do corpo.
      const xNaReta = quadril.x + (tornozelo.x - quadril.x) * (joelho.y - quadril.y) / (tornozelo.y - quadril.y);
      const paraDentro = Math.sign(centroX - quadril.x) * (joelho.x - xNaReta) > 0;
      const desvio = 180 - anguloEm(quadril, joelho, tornozelo);
      // Posição do pé em relação ao centro do corpo, no mesmo instante do apoio (positivo = do lado da própria perna).
      const noContato = ev.i0, e0 = P("quadrilE", noContato), d0 = P("quadrilD", noContato), tn = P("tornozelo" + l, noContato);
      const largura = e0 && d0 && tn && Math.abs(d0.x - e0.x) > 1e-4
        ? Math.sign((l === "E" ? e0.x : d0.x) - (e0.x + d0.x) / 2) * (tn.x - (e0.x + d0.x) / 2) / Math.abs(d0.x - e0.x)
        : null;
      return { lado: l, valgo: paraDentro ? desvio : -desvio, largura };
    }).filter(Boolean);
    if (detalhes.length < 4) throw new Error("Não foi possível medir os joelhos. Confira se as pernas aparecem inteiras durante toda a corrida.");
    resultado.frontal = {
      pelve: mediana(amplitudes),
      valgo: mediana(detalhes.map(d => d.valgo)),
      valgoPorPerna: {
        E: mediana(detalhes.filter(d => d.lado === "E").map(d => d.valgo)),
        D: mediana(detalhes.filter(d => d.lado === "D").map(d => d.valgo))
      },
      largura: mediana(detalhes.map(d => d.largura).filter(v => v !== null))
    };
  }

  // ---------- Velocidade e ritmo (pace) ----------
  const velocidade = { ms: null, kmh: null, ritmo: null, passoM: null, fonte: null, motivo: null };
  if (esteiraKmh) {
    velocidade.ms = esteiraKmh / 3.6;
    velocidade.fonte = "esteira";
  } else if (frontal) {
    velocidade.motivo = "Na vista frontal o ritmo precisa da velocidade da esteira. Digite-a no campo ao lado.";
  } else {
    const ts = [], xs = [];
    for (let i = 0; i < n; i++) {
      const q = meio(P("quadrilE", i), P("quadrilD", i));
      if (q) { ts.push(t[i]); xs.push(q.x); }
    }
    const { inclinacao, r2 } = regressao(ts, xs);
    const deslocamento = Math.abs(inclinacao) * (ts[ts.length - 1] - ts[0]); // em alturas da imagem
    if (deslocamento < 1.5 * alturaImg) {
      velocidade.motivo = "A pessoa quase não atravessou o quadro: parece esteira, ou a câmera acompanhou a corrida. Informe a velocidade da esteira para calcular o ritmo.";
    } else if (r2 < 0.85) {
      velocidade.motivo = "A pessoa não atravessou o quadro em linha reta, com velocidade constante. Grave de novo, com a câmera parada e a pessoa passando de um lado ao outro.";
    } else {
      velocidade.ms = Math.abs(inclinacao) * alturaM / alturaImg;
      velocidade.fonte = "video";
    }
  }
  if (velocidade.ms) {
    velocidade.kmh = velocidade.ms * 3.6;
    velocidade.ritmo = 1000 / velocidade.ms; // segundos por km
    velocidade.passoM = velocidade.ms / (cadencia / 60);
  }
  resultado.velocidade = velocidade;

  // ---------- Avisos de qualidade ----------
  const qualidade = [];
  if (fps < 30) qualidade.push(`O vídeo tem só ${Math.round(fps)} quadros por segundo: o tempo de contato fica impreciso (cada quadro é ${Math.round(1000 / fps)} ms).`);
  if (eventos.length < 10) qualidade.push("Poucos passos analisados; a média fica menos confiável. Grave mais tempo.");
  if (velocidade.ms && (velocidade.ms < 1.5 || velocidade.ms > 8.5)) qualidade.push("A velocidade ficou fora do esperado para uma corrida; confira a altura informada e se a câmera estava parada.");
  if (completos < n * 0.85) qualidade.push("Em parte do vídeo o corpo não foi bem detectado. Mais luz e roupa que contraste com o fundo ajudam.");
  if (limpeza.descartadas > 0.1) qualidade.push(`Em ${Math.round(limpeza.descartadas * 100)}% dos quadros a perna foi confundida com outra coisa (como a estrutura da esteira) e ficou de fora. Um fundo mais limpo atrás das pernas ajuda.`);
  resultado.qualidade = qualidade;
  resultado.pernasDescartadas = limpeza.descartadas;

  resultado.alertas = montarAlertas(resultado);
  resultado.dicas = montarDicas(resultado);
  return resultado;
}

// ---------- Pontos de atenção e dicas ----------
const ORDEM_NIVEL = { alerta: 0, atencao: 1, bom: 2, info: 3 };
const num = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });

function montarAlertas(r) {
  const a = [];
  const add = (id, nivel, titulo, texto) => a.push({ id, nivel, titulo, texto });

  // Cadência
  const L = LIMITES;
  const cad = Math.round(r.cadencia);
  if (r.cadencia < L.cadencia.atencaoAbaixo)
    add("cadencia", r.cadencia < L.cadencia.alertaAbaixo ? "alerta" : "atencao", `Cadência baixa: ${cad} passos/min`,
      "Passos mais lentos e longos costumam vir com o pé pousando à frente do corpo, o que aumenta o impacto em canela, joelho e quadril. Tente subir cerca de 5% aos poucos, por exemplo seguindo um metrônomo.");
  else if (r.cadencia > L.cadencia.atencaoAcima)
    add("cadencia", "atencao", `Cadência alta: ${cad} passos/min`,
      "É normal em ritmos rápidos. Em um ritmo leve, pode indicar passos curtos demais para a velocidade.");
  else add("cadencia", "bom", `Cadência boa: ${cad} passos/min`, "Está numa faixa em que o impacto de cada passada costuma ser menor.");

  add("contato", "info", `Tempo de contato: ${num(r.contato * 1000)} ms`,
    `Quanto tempo o pé fica no chão a cada passo (medido com precisão de ±${num(1000 / r.fps)} ms). Costuma cair conforme você corre mais rápido ou fica mais eficiente.`);

  if (r.assimetria.contato !== null) {
    const nv = nivelAcima(r.assimetria.contato, L.assimetriaContato);
    const lado = r.contatoPorLado.E > r.contatoPorLado.D ? "esquerda" : "direita";
    add("assimetria", nv, nv === "bom" ? "Pernas equilibradas" : `Assimetria entre as pernas: ${num(r.assimetria.contato, 1)}%`,
      nv === "bom" ? `O tempo de contato é parecido nas duas pernas (diferença de ${num(r.assimetria.contato, 1)}%).`
        : `O pé fica mais tempo no chão na perna ${lado}. Pode ser costume, mas também pode indicar que uma perna está sendo poupada (dor, fraqueza ou rigidez). Se houver dor, procure um fisioterapeuta.`);
  }
  if (r.assimetria.passo !== null && nivelAcima(r.assimetria.passo, L.assimetriaPasso) !== "bom")
    add("assimetria-passo", nivelAcima(r.assimetria.passo, L.assimetriaPasso), `Passos desiguais: ${num(r.assimetria.passo, 1)}%`,
      "O tempo entre o passo de uma perna e o da outra é diferente. Costuma acompanhar a assimetria de contato.");

  const lat = r.lateral;
  if (lat) {
    const cm = Math.round(lat.aFrente);
    const nvCanela = nivelAcima(lat.canela, L.canela);
    const freio = lat.pisada.dominante === "calcanhar" && lat.pisada.calcanhar > 60;
    add("canela", nvCanela,
      nvCanela === "bom" ? "Pisada sob o corpo" : "Pisada à frente do corpo",
      nvCanela === "bom"
        ? `Ao tocar o chão, a canela fica quase na vertical (${num(lat.canela)}°) e o pé cai perto do quadril (${cm} cm à frente). É o que reduz o "freio" a cada passo.`
        : `Ao tocar o chão a canela está ${num(lat.canela)}° à frente da vertical e o pé cai ${cm} cm à frente do quadril${freio ? ", e com o calcanhar primeiro" : ""}. Isso funciona como freio a cada passo e joga mais impacto em canela, joelho e quadril. Procure pousar o pé mais perto de baixo do quadril, com passos mais curtos e mais rápidos.`);

    const nvJoelho = nivelAbaixo(lat.joelho, L.joelhoNoContato);
    add("joelho", nvJoelho, nvJoelho === "bom" ? "Joelho amortece o contato" : "Joelho quase reto ao tocar o chão",
      nvJoelho === "bom" ? `O joelho está dobrado ${num(lat.joelho)}° quando o pé toca o chão, o que ajuda a absorver o impacto.`
        : `O joelho está só ${num(lat.joelho)}° dobrado no contato. Com a perna rígida, o impacto sobe direto para o quadril e a lombar. Deixe o joelho dobrar um pouco ao pousar, de forma suave.`);

    const rotulo = { calcanhar: "calcanhar", medio: "meio do pé", antepe: "parte da frente do pé" }[lat.pisada.dominante];
    add("pisada", "info", `Pisada: ${rotulo}`,
      `Calcanhar ${num(lat.pisada.calcanhar)}%, meio do pé ${num(lat.pisada.medio)}%, parte da frente ${num(lat.pisada.antepe)}%. Nenhum tipo é certo para todo mundo; o que pesa mais é onde o pé cai em relação ao corpo (veja a pisada à frente) e a rapidez dos passos.`);

    if (lat.tronco !== null) {
      const nv = lat.tronco < L.tronco.atrasAbaixo ? "atencao" : nivelAcima(lat.tronco, L.tronco);
      add("tronco", nv,
        nv === "bom" ? `Tronco com boa inclinação: ${num(lat.tronco)}°` : lat.tronco < 0 ? `Tronco inclinado para trás: ${num(lat.tronco)}°` : `Tronco muito inclinado à frente: ${num(lat.tronco)}°`,
        nv === "bom" ? "Uma leve inclinação à frente ajuda a manter o ritmo sem sobrecarregar."
          : lat.tronco < 0 ? "Correr inclinado para trás aumenta o freio. Imagine ser puxado pelo peito, com leve inclinação a partir dos tornozelos."
            : "Inclinar demais costuma sobrecarregar a lombar e a parte de trás da coxa. Incline o corpo todo a partir dos tornozelos, não só dobrando na cintura.");
    }
    if (lat.oscilacao !== null) {
      const nv = nivelAcima(lat.oscilacao, L.oscilacao);
      add("oscilacao", nv, nv === "bom" ? `Pouco sobe e desce: ${num(lat.oscilacao, 1)} cm` : `Muito sobe e desce: ${num(lat.oscilacao, 1)} cm`,
        nv === "bom" ? "O corpo avança sem gastar energia saltando para cima."
          : "Uma parte da energia vai para cima em vez de ir para a frente, e a aterrissagem fica mais forte. Pense em correr \"silencioso\", com passos baixos, como se o teto fosse baixo.");
    }
  }

  const fr = r.frontal;
  if (fr) {
    if (fr.pelve !== null) {
      const nv = nivelAcima(fr.pelve, L.pelve);
      add("pelve", nv, nv === "bom" ? `Pelve estável: ${num(fr.pelve, 1)}°` : `Pelve inclinando para os lados: ${num(fr.pelve, 1)}°`,
        nv === "bom" ? "O quadril fica nivelado enquanto você apoia em cada perna."
          : "O quadril cai para o lado da perna que está no ar. Costuma ligar-se à fraqueza dos glúteos e está associado a dor no joelho e na lateral da coxa. Fortalecer glúteo médio costuma ajudar.");
    }
    if (fr.valgo !== null) {
      const dentro = Math.max(fr.valgoPorPerna.E ?? -99, fr.valgoPorPerna.D ?? -99);
      const nv = nivelAcima(dentro, L.valgo);
      const perna = (fr.valgoPorPerna.E ?? -99) > (fr.valgoPorPerna.D ?? -99) ? "esquerda" : "direita";
      add("valgo", nv, nv === "bom" ? "Joelhos alinhados" : `Joelho indo para dentro (perna ${perna}): ${num(dentro)}°`,
        nv === "bom" ? "Os joelhos seguem alinhados com quadril e tornozelo no apoio."
          : "No apoio o joelho cai para dentro da linha do quadril ao tornozelo. É um padrão ligado a dor na frente do joelho. Fortalecer glúteos e treinar agachamento unilateral com o joelho apontando para o segundo dedo do pé ajuda.");
    }
    if (fr.largura !== null) {
      const nv = nivelAbaixo(fr.largura, L.largura);
      if (nv !== "bom")
        add("largura", nv, nv === "alerta" ? "Pés cruzando a linha do corpo" : "Pés muito juntos no apoio",
          "Pousar com os pés muito próximos do centro (ou cruzando) pode aumentar a carga na lateral do joelho e do quadril. Tente pousar com os pés um pouco mais afastados, como se corresse sobre duas linhas paralelas.");
    }
  }

  return a.sort((x, y) => ORDEM_NIVEL[x.nivel] - ORDEM_NIVEL[y.nivel]);
}

function montarDicas(r) {
  const tem = id => r.alertas.some(a => a.id === id && (a.nivel === "alerta" || a.nivel === "atencao"));
  const d = [];
  if (tem("canela") || tem("cadencia")) d.push("Suba a cadência de 5 em 5%: use um metrônomo ou uma playlist de 170 a 180 batidas por minuto e corra \"no ritmo da música\". Passos curtos e rápidos reduzem o freio.");
  if (tem("canela")) d.push("Pense em pousar o pé embaixo do quadril, não na frente do corpo. Levante o joelho, não estique a perna à frente.");
  if (tem("joelho")) d.push("Pouse com leveza e deixe o joelho dobrar um pouco: o som dos passos deve ficar mais baixo.");
  if (tem("tronco")) d.push("Mantenha o olhar à frente, ombros relaxados e uma leve inclinação do corpo todo, a partir dos tornozelos.");
  if (tem("oscilacao")) d.push("Para saltar menos, mantenha os passos baixos e empurre o chão para trás, não para cima.");
  if (tem("assimetria") || tem("assimetria-passo")) d.push("Faça exercícios de uma perna só (agachamento unilateral, ponte com uma perna, subida em degrau) e compare os lados. Se uma perna estiver claramente mais fraca ou dolorida, vale uma avaliação.");
  if (tem("pelve")) d.push("Fortaleça o glúteo médio: prancha lateral, abdução com elástico e passada lateral com mini-band, duas ou três vezes por semana.");
  if (tem("valgo")) d.push("Treine agachamento unilateral olhando-se no espelho: o joelho deve apontar para o segundo dedo do pé, sem cair para dentro.");
  if (tem("largura")) d.push("Imagine duas linhas paralelas no chão, uma sob cada quadril, e pouse os pés nelas.");
  d.push("Mude uma coisa por vez e grave de novo no mesmo lugar e no mesmo ângulo para comparar.");
  d.push("Aumente a distância e a velocidade aos poucos, e se uma dor persistir por mais de alguns dias, procure um fisioterapeuta ou médico do esporte.");
  return d;
}
