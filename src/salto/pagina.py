"""Tela de medição do salto vertical (salto/index.html).

O cálculo, a câmera e o MediaPipe ficam em medidor.js; o teste do cálculo está em
visao-computacional/teste_salto.js.
"""
from pathlib import Path

from src.salto.estilo import CSS
from src.comum.montar import documento, tag

PASTA = Path(__file__).parent
TITULO = "Salto vertical"
DESTINO = "salto/index.html"
EXTRAS = [PASTA.parent / "comum" / "supabase.js", PASTA.parent / "comum" / "protecao.js"]
SCRIPT = PASTA / "medidor.js"  # copiado para a pasta da página; o CSS (CSS) vira estilo.css


def camera() -> str:
    palco = tag(
        "div",
        tag("video", id="video", playsinline=True, muted=True),
        tag("canvas", id="esqueleto"),
        tag("span", "0,0 s", id="tempo", hidden=True),
        classe="palco",
    )
    estado = tag(
        "p", "Deixe a câmera parada, com o corpo inteiro e os pés visíveis durante todo o salto.",
        id="estado", role="status",
    )
    botoes = tag(
        "div",
        tag("button", "Abrir câmera", id="camera", classe="principal"),
        tag("button", "Gravar", id="gravar", classe="principal", hidden=True),
        tag("label", "Usar vídeo pronto", tag("input", id="arquivo", type="file", accept="video/*"),
            classe="arquivo", id="rotuloArquivo"),
        tag("button", "Baixar vídeo", id="baixar", hidden=True),
        classe="botoes",
    )
    return tag("section", palco, estado, botoes)


def resultado() -> str:
    medidas = tag(
        "dl",
        tag("dt", "Tempo de voo"), tag("dd", "–", id="voo"),
        tag("dt", "Melhor salto"), tag("dd", "–", id="melhor"),
        tag("dt", "Quadros por segundo analisados"), tag("dd", "–", id="fps"),
    )
    detalhes = tag(
        "details",
        tag("summary", "Detalhes da medição"),
        tag("dl", id="detalhesLista"),
        tag("button", "Copiar diagnóstico", id="copiar"),
        id="detalhes", hidden=True,
    )
    tabela = tag(
        "table",
        tag("thead", tag("tr", tag("th", "Quando"), tag("th", "Voo"), tag("th", "Altura"))),
        tag("tbody", id="historico"),
    )
    historico = tag(
        "div",
        tag("h2", "Tentativas"), tabela, tag("button", "Limpar tentativas", id="limpar"),
        id="blocoHistorico", hidden=True,
    )
    return tag(
        "section",
        tag("h2", "Último salto"),
        tag("div", tag("span", "–", id="altura"), " ", tag("small", "cm"), classe="altura"),
        tag("div", "Grave um vídeo para medir.", classe="suave", id="margem"),
        medidas, detalhes, historico,
        classe="painel",
    )


def gerar() -> str:
    corpo = tag("main", tag("h1", "Salto vertical"), tag("button", "Sair", id="sair", classe="sair"), tag("div", camera(), resultado(), classe="colunas"))
    return documento(
        TITULO, corpo, origem="src/salto/pagina.py",
        estilos=["estilo.css"], scripts=["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2", "supabase.js", "protecao.js", "medidor.js"],
    )
