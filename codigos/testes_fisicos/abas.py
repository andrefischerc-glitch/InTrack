"""Abas para escolher o tipo de medida (salto ou corrida). Aparecem no alto das duas páginas."""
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
