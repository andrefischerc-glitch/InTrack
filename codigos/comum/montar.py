"""Ferramentas para montar HTML em Python, compartilhadas por todas as páginas."""
from html import escape

SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"


def publicados(scripts) -> list:
    """Caminhos dos scripts no site: todo .js listado em SCRIPTS (relativo a codigos/) é copiado para site/scripts/."""
    return [f"../scripts/{s.rsplit('/', 1)[-1]}" for s in scripts]


# Elementos que não têm conteúdo nem tag de fechamento.
SEM_FECHAMENTO = {"input", "img", "meta", "br", "link"}

# "class" e "for" são palavras reservadas do Python: usamos "classe" e "para".
APELIDOS = {"classe": "class", "para": "for"}


def atributos(valores: dict) -> str:
    """Converte {"id": "x", "hidden": True} em ' id="x" hidden'. Sublinhado vira hífen: aria_controls -> aria-controls."""
    partes = []
    for nome, valor in valores.items():
        nome = APELIDOS.get(nome, nome.replace("_", "-"))
        if valor is True:
            partes.append(nome)
        elif valor is not False and valor is not None:
            partes.append(f'{nome}="{escape(str(valor), quote=True)}"')
    return (" " + " ".join(partes)) if partes else ""


def tag(nome: str, *filhos: str, **valores) -> str:
    """Monta um elemento HTML. Os filhos são textos ou outros elementos já montados."""
    abertura = f"<{nome}{atributos(valores)}>"
    if nome in SEM_FECHAMENTO:
        return abertura
    if len(filhos) <= 1 and not any("\n" in f for f in filhos):
        return f"{abertura}{''.join(filhos)}</{nome}>"
    recuados = "\n".join("  " + linha for filho in filhos for linha in filho.split("\n"))
    return f"{abertura}\n{recuados}\n</{nome}>"


def documento(titulo: str, corpo: str, origem: str, estilos=(), scripts=(), cabecalho: str = "") -> str:
    """Monta o arquivo HTML completo. Ele só referencia os arquivos de estilo (.css) e de código (.js), sem conter código."""
    estilo = "".join(f'<link rel="stylesheet" href="{escape(e, quote=True)}">\n' for e in estilos)
    script = "".join(f'<script src="{escape(s, quote=True)}"></script>\n' for s in scripts)
    return (
        "<!DOCTYPE html>\n"
        '<html lang="pt-BR">\n'
        "<head>\n"
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<!-- Arquivo gerado por build.py a partir de {origem}. Não edite aqui: altere o código em codigos/ e rode build.py. -->\n"
        f"{cabecalho}"
        f"<title>{escape(titulo)}</title>\n"
        f"{estilo}"
        "</head>\n"
        "<body>\n"
        f"{corpo}\n"
        f"{script}"
        "</body>\n"
        "</html>\n"
    )
