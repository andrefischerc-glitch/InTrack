"""Ferramentas para escrever CSS em Python.

Uso:
    css(
        regra("body", margin="0", font_size="16px"),        # sublinhado vira hífen: font_size -> font-size
        regra(":root", **{"--cor": "#fff"}),                  # variáveis CSS entram por **{...}
        media("(max-width: 820px)", regra("body", margin="8px")),
    )
"""
from typing import NamedTuple


class Regra(NamedTuple):
    seletor: str
    propriedades: dict


class Media(NamedTuple):
    consulta: str
    regras: tuple


def regra(seletor: str, **propriedades) -> Regra:
    return Regra(seletor, propriedades)


def media(consulta: str, *regras: Regra) -> Media:
    return Media(consulta, regras)


def _nome(propriedade: str) -> str:
    return propriedade.replace("_", "-")


def _texto_regra(r: Regra, recuo: str) -> str:
    linhas = [f"{recuo}{r.seletor} {{"]
    linhas += [f"{recuo}  {_nome(p)}: {v};" for p, v in r.propriedades.items()]
    linhas.append(f"{recuo}}}")
    return "\n".join(linhas)


def css(*itens) -> str:
    """Junta regras e blocos @media em um texto CSS."""
    blocos = []
    for item in itens:
        if isinstance(item, Media):
            internas = "\n".join(_texto_regra(r, "    ") for r in item.regras)
            blocos.append(f"  @media {item.consulta} {{\n{internas}\n  }}")
        else:
            blocos.append(_texto_regra(item, "  "))
    return "\n".join(blocos)
