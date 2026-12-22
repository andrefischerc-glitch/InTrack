"""Tela de medição do salto vertical (site/testes-fisicos/salto.html).

O cálculo, a câmera e o MediaPipe ficam em medidor.js; o teste do cálculo está em
codigos/testes_fisicos/salto/teste_salto.js.
"""
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.testes_fisicos.abas import abas
from codigos.testes_fisicos.salto.estilo import CSS

TITULO = "Salto vertical"
DESTINO = "site/testes-fisicos/salto.html"
ESTILO = "salto"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/salto.css
SCRIPTS = ["comum/supabase.js", "comum/protecao.js", "testes_fisicos/salto/medidor.js"]  # caminhos em codigos/, copiados para site/scripts/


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
    ajuste = tag(
        "div",
        tag("label", "Tamanho do círculo", para="raio"),
        tag("input", id="raio", type="range", min=5, max=20, step=1, value=10),
        tag("output", "10%", id="raioValor", **{"for": "raio"}),
        tag("button", "Padrão", id="raioPadrao", type="button"),
        classe="ajuste",
    )
    dica = tag(
        "p",
        "O círculo aparece em volta dos seus pés durante a análise. Maior: ignora passinhos e balanços. "
        "Menor: percebe a saída do chão mais cedo. Vale para a próxima medição.",
        classe="suave",
    )
    return tag("section", palco, estado, botoes, ajuste, dica)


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
    corpo = tag("main", tag("h1", "Medir"), abas("salto"), tag("button", "Sair", id="sair", classe="sair"), tag("div", camera(), resultado(), classe="colunas"))
    return documento(
        TITULO, corpo, origem="codigos/testes_fisicos/salto/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
