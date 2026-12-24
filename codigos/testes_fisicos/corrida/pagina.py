"""Tela de análise de corrida (site/testes-fisicos/corrida.html).

O cálculo (cadência, pisada, riscos, ritmo) fica em corrida_calculo.js; a câmera e o MediaPipe, em corrida.js.
O teste do cálculo está em testes_automaticos/teste_corrida.js.
"""
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.testes_fisicos.abas import tela
from codigos.testes_fisicos.corrida.estilo import CSS

TITULO = "Corrida · InTrack"
DESTINO = "site/testes-fisicos/corrida.html"
ESTILO = "corrida"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/corrida.css; a base visual vem de salto.css
SCRIPTS = [  # caminhos em codigos/, copiados para site/scripts/
    "comum/supabase.js", "comum/protecao.js", "comum/publicar.js", "testes_fisicos/corrida/corrida_calculo.js", "testes_fisicos/corrida/corrida.js",
]

DICA_LATERAL = (
    "Câmera parada, de lado e na altura do quadril, a uns 3 a 5 metros. Deixe o corpo inteiro no quadro e corra "
    "atravessando a imagem (ou na esteira). Grave de 8 a 15 segundos."
)


def opcoes() -> str:
    vista = tag(
        "div",
        tag("label", "Posição da câmera", para="vista"),
        tag("select", tag("option", "De lado", value="lateral"), tag("option", "De frente ou de costas", value="frontal"), id="vista"),
        classe="opcao",
    )
    altura = tag(
        "div",
        tag("label", "Sua altura (cm)", para="altura"),
        tag("input", id="altura", type="number", min=120, max=220, value=170, inputmode="numeric", aria_describedby="altura-origem"),
        # Aparece quando corrida.js preenche a altura salva em Configurações > Dados pessoais.
        tag("p", 'Das suas <a href="../configuracoes/configuracoes.html#dados">configurações</a>', id="altura-origem", classe="origem", hidden=True),
        classe="opcao",
    )
    esteira = tag(
        "div",
        tag("label", "Velocidade da esteira (km/h)", para="esteira"),
        tag("input", id="esteira", type="number", min=3, max=30, step=0.1, placeholder="Vazio, ao ar livre", inputmode="decimal"),
        classe="opcao",
    )
    return tag("div", vista, altura, esteira, classe="opcoes")


def camera() -> str:
    palco = tag(
        "div",
        tag("video", id="video", playsinline=True, muted=True),
        tag("canvas", id="esqueleto"),
        tag("span", "0,0 s", id="tempo", hidden=True),
        classe="palco",
    )
    estado = tag("p", DICA_LATERAL, id="estado", role="status")
    botoes = tag(
        "div",
        tag("button", "Abrir câmera", id="camera", classe="principal"),
        tag("button", "Gravar", id="gravar", classe="principal", hidden=True),
        tag("label", "Usar vídeo pronto", tag("input", id="arquivo", type="file", accept="video/*"),
            classe="arquivo", id="rotuloArquivo"),
        classe="botoes",
    )
    return tag("section", palco, estado, opcoes(), botoes)


def resultado() -> str:
    return tag(
        "section",
        tag("h2", "Ritmo (pace)"),
        tag("div", tag("span", "–", id="ritmo"), " ", tag("small", "/km"), classe="altura"),
        tag("div", "Grave ou escolha um vídeo de corrida para analisar.", classe="suave", id="ritmoInfo"),
        tag("dl", id="medidas"),
        tag("div", tag("h2", "Pontos de atenção"), tag("ul", id="listaAlertas", classe="alertas"), id="blocoAlertas", hidden=True),
        tag("div", tag("h2", "Como correr melhor"), tag("ul", id="listaDicas", classe="dicas"), id="blocoDicas", hidden=True),
        tag("div", id="qualidade", classe="suave"),
        tag(
            "p",
            "São estimativas feitas pela câmera, sem valor de diagnóstico. Não substituem a avaliação de um "
            "fisioterapeuta ou treinador. Se sentir dor, procure um profissional.",
            classe="suave aviso-medico",
        ),
        classe="painel",
    )


def gerar() -> str:
    corpo = tela("corrida", tag("div", camera(), resultado(), classe="colunas"))
    return documento(
        TITULO, corpo, origem="codigos/testes_fisicos/corrida/pagina.py",
        estilos=["../estilos/salto.css", f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
