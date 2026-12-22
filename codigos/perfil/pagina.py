"""Página de perfil do atleta (site/perfil/perfil.html). PROTÓTIPO: os dados abaixo são de exemplo, ainda sem Supabase.

Segue o visual do cadastro: a "pista" vermelha guarda quem é o atleta e a "folha" de papel guarda o que ele publica.
"""
from codigos.perfil.estilo import CSS
from codigos.comum.montar import documento, tag

TITULO = "Perfil · InTrack"
DESTINO = "site/perfil/perfil.html"
ESTILO = "perfil"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/perfil.css

# Dados de exemplo. Depois virão da tabela perfis (e de posts/seguidores) no Supabase.
ATLETA = {
    "nome": "Marina Duarte",
    "usuario": "marinaduarte",
    "esporte": "Vôlei",
    "posicao": "Ponteira",
    "cidade": "Curitiba, PR",
    "bio": "Ponteira do Clube Atlético Curitiba. Treinando para passar dos 60 cm de impulsão até julho.",
    "numeros": [("48", "Publicações"), ("1,2 mil", "Seguidores"), ("312", "Seguindo")],
}

# Melhores marcas (vêm dos testes de salto e corrida).
MARCAS = [
    ("Salto", "54", "cm", "12 dez"),
    ("Cadência", "172", "ppm", "8 dez"),
    ("Ritmo", "4:52", "/km", "8 dez"),
]

# Publicações de exemplo: (texto, cor do quadro, é vídeo?).
PUBLICACOES = [
    ("Novo recorde: 54 cm", "pista", True),
    ("Treino de bloqueio", "tinta", False),
    ("Final estadual", "verde", False),
    ("Pliometria · semana 6", "areia", True),
    ("Corrida leve 6 km", "tinta", False),
    ("Dia de jogo", "pista", False),
    ("Saque viagem", "areia", True),
    ("Pré-temporada", "verde", False),
    ("50 cm pela 1ª vez", "tinta", True),
]

PLAY = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0l12 7-12 7z" fill="currentColor"/></svg>'


def iniciais(nome: str) -> str:
    partes = nome.split()
    return (partes[0][0] + partes[-1][0]).upper()


def identidade() -> str:
    """Pista: foto, nome, esporte, bio, números e ações do atleta."""
    a = ATLETA
    numeros = tag(
        "ul",
        *[tag("li", tag("strong", valor), tag("span", rotulo)) for valor, rotulo in a["numeros"]],
        classe="numeros",
    )
    acoes = tag(
        "div",
        tag("button", "Editar perfil", type="button", classe="primario"),
        tag("button", "Compartilhar", type="button", classe="secundario"),
        classe="acoes",
    )
    return tag(
        "aside",
        tag("a", "InTrack", href="#", classe="logo"),
        tag("div", iniciais(a["nome"]), classe="foto", role="img", aria_label=f"Foto de {a['nome']}"),
        tag("h1", a["nome"]),
        tag("p", "@" + a["usuario"], classe="arroba"),
        tag("p", f"{a['esporte']} · {a['posicao']} · {a['cidade']}", classe="meta"),
        tag("p", a["bio"], classe="bio"),
        numeros,
        acoes,
        classe="pista",
    )


def navegacao() -> str:
    itens = [("Feed", "#", False), ("Testes", "../testes-fisicos/salto.html", False), ("Perfil", "#", True)]
    links = [tag("a", texto, href=href, aria_current="page" if atual else None) for texto, href, atual in itens]
    return tag("nav", *links, classe="menu", aria_label="Principal")


def marcas() -> str:
    cartoes = [
        tag(
            "li",
            tag("span", rotulo, classe="rotulo"),
            tag("strong", valor, tag("small", unidade)),
            tag("span", data, classe="data"),
        )
        for rotulo, valor, unidade, data in MARCAS
    ]
    return tag(
        "section",
        tag("h2", "Melhores marcas"),
        tag("ul", *cartoes, classe="marcas"),
    )


def abas() -> str:
    nomes = ["Publicações", "Vídeos", "Marcas"]
    botoes = [
        tag("button", nome, type="button", role="tab", aria_selected="true" if i == 0 else "false")
        for i, nome in enumerate(nomes)
    ]
    return tag("div", *botoes, classe="abas", role="tablist", aria_label="Conteúdo do perfil")


def grade() -> str:
    quadros = [
        tag(
            "a",
            tag("span", PLAY, classe="video") if video else "",
            tag("span", texto, classe="legenda"),
            href="#", classe=f"quadro cor-{cor}", aria_label=("Vídeo: " if video else "Foto: ") + texto,
        )
        for texto, cor, video in PUBLICACOES
    ]
    return tag("div", *quadros, classe="grade", role="tabpanel")


def gerar() -> str:
    folha = tag("main", navegacao(), marcas(), abas(), grade(), classe="folha")
    corpo = identidade() + "\n" + folha
    return documento(TITULO, corpo, origem="codigos/perfil/pagina.py", estilos=[f"../estilos/{ESTILO}.css"])
