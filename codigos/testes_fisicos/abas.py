"""Topo das telas de testes: o menu do app (comum/app.py) e, dentro da coluna do app, o título "Testes", o "Sair" e as
abas para escolher o tipo de medida (salto ou corrida)."""
from codigos.comum.app import menu
from codigos.comum.montar import tag

MEDIDAS = [
    ("salto", "Salto vertical", "salto.html"),
    ("corrida", "Corrida", "corrida.html"),
]


def abas(ativa: str) -> str:
    links = [
        tag("a", nome, href=endereco, aria_current="page" if chave == ativa else None)
        for chave, nome, endereco in MEDIDAS
    ]
    return tag("nav", *links, classe="abas", aria_label="Tipo de medida")


def tela(ativa: str, *conteudo: str) -> str:
    """A tela inteira de um teste: menu do app em cima e, na coluna do app, título, Sair, abas e o conteúdo."""
    topo = tag("div", tag("h1", "Testes"), tag("button", "Sair", id="sair", classe="sair", type="button"), classe="topo")
    return menu("testes") + "\n" + tag("div", tag("main", topo, abas(ativa), *conteudo), classe="app")
