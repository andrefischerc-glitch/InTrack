// Testa o cálculo de medidor.js com dados simulados. Rodar (na raiz): node testes_automaticos/teste_salto.js
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const fonte = fs.readFileSync(path.join(__dirname, "..", "codigos", "testes_fisicos", "salto", "medidor.js"), "utf8");
const codigo = fonte.slice(fonte.indexOf("// ---------- Configuração"), fonte.indexOf("// ---------- MediaPipe"));
const medirSalto = new Function("document", codigo + "; return medirSalto;")({ getElementById: () => ({}) });

const FPS = 30, CHAO = 0.75, VOO = 0.6;
// Voo parabólico entre 1 s e 1,6 s; 3 s de vídeo.
const salto = t => (t > 1 && t < 1 + VOO ? 2 * (t - 1) * (1 + VOO - t) : 0);
const filmar = (ajuste = () => ({})) => Array.from({ length: 3 * FPS }, (_, i) => {
  const t = i / FPS;
  return { t, x: 0.8, y: CHAO - salto(t), ...ajuste(t, i) };
});
const perto = quadros => assert.ok(Math.abs(medirSalto(quadros).voo - VOO) <= 1.5 / FPS, `voo: ${medirSalto(quadros).voo}`);
const recusa = quadros => assert.throws(() => medirSalto(quadros), /Nenhum salto completo/);

// Câmera parada.
perto(filmar());
// Corpo perdido perto do ponto mais alto não divide o voo.
perto(filmar((t, i) => (i === 38 || i === 39 || i === 41 ? { x: null, y: null } : {})));
// Câmera tremendo devagar: o círculo acompanha os pés.
perto(filmar(t => ({ y: CHAO + 0.01 * Math.sin(t * 2) - salto(t) })));
// Câmera desloca mais que LIMIAR durante o voo: recusa em vez de medir errado.
recusa(filmar(t => ({ y: CHAO - 0.05 * Math.min(Math.max(t - 1, 0) / VOO, 1) - salto(t) })));
// Câmera inclina depois do salto e os pés não voltam: só o salto conta.
perto(filmar(t => (t > 2 ? { y: CHAO - 0.7 * (t - 2) } : {})));
// Só movimento de câmera, sem salto.
recusa(filmar(t => ({ y: CHAO - Math.max(0, t - 2) * 0.7 })));
recusa(filmar(t => ({ y: CHAO - 0.1 * t })));
// Andar para o lado não é salto.
recusa(filmar(t => ({ x: 0.3 + 0.4 * t, y: CHAO })));
// Aterrissar fora do círculo não conta.
recusa(filmar(t => ({ x: t > 1 ? 0.8 + Math.min(t - 1, VOO) * 0.5 : 0.8 })));
// Queda não vista: o momento da volta é desconhecido.
recusa(filmar(t => (t > 1.4 && t < 1.8 ? { x: null, y: null } : {})));

// Vale o primeiro salto completo, mesmo que depois venha outro mais longo.
perto(filmar(t => (t > 1.9 && t < 2.8 ? { y: CHAO - 2 * (t - 1.9) * (2.8 - t) } : {})));

// Detalhes para diagnóstico: instante de saída e de volta, quadros no ar e quanto o pé subiu.
{
  const r = medirSalto(filmar());
  assert.ok(Math.abs(r.decolagem - 1) <= 2 / FPS, `decolagem: ${r.decolagem}`);
  assert.ok(Math.abs(r.pouso - 1.6) <= 2 / FPS, `pouso: ${r.pouso}`);
  assert.ok(Math.abs(r.quadrosVoo - VOO * FPS) <= 3, `quadros no ar: ${r.quadrosVoo}`);
  assert.ok(Math.abs(r.subida - 0.18) <= 0.02, `subida: ${r.subida}`);
}

console.log("Tudo certo.");
