"""Moldura do app, igual em todas as telas de dentro (perfil e testes físicos).

  cores        as do guia de estilo, com fundo branco
  menu         Feed, Testes e Perfil, mais o botão Publicar, que abre a janela de nova publicação
               (comum/publicar.py e publicar.js).
               No computador é uma barra fixa no topo, centralizada; no celular vira uma barra no rodapé.
  .app         a coluna do meio, com contorno na cor de acento dos lados (só no computador)

Uso numa tela:
    pagina.py  menu("perfil") + tag("div", ..., classe="app")
    estilo.py  CSS = css(*base("640px"), ...regras da própria tela)
As telas ficam um nível abaixo de site/ (site/perfil/, site/testes-fisicos/), por isso os links começam com "../".
"""
from codigos.comum.estilo import media, regra
from codigos.comum.montar import tag
from codigos.comum.publicar import janela, regras, regras_celular

CORES = {
    "--argila": "#c4492a",  # acento: botão Publicar, item atual do menu, contorno do app
    "--tinta": "#14201b",   # texto e botões principais
    "--papel": "#ffffff",   # fundo
    "--linha": "#d9dcda",   # linhas finas
    "--suave": "#5d675f",   # texto de apoio
    "--verde": "#0b6b4f",   # links em texto e foco
    "--pista": "#c4391d",   # vermelho da marca (fundo do banner)
    "--titulo": "\"Bahnschrift\", \"Arial Narrow\", \"Helvetica Neue Condensed\", \"Roboto Condensed\", sans-serif",
    "--texto": "\"Segoe UI\", \"Helvetica Neue\", Roboto, Arial, sans-serif",
}

CELULAR = "(max-width: 820px)"

# (chave, texto, endereço)
ITENS = [
    ("feed", "Feed", "../feed/feed.html"),
    ("testes", "Testes", "../testes-fisicos/salto.html"),
    ("perfil", "Perfil", "../perfil/perfil.html"),
]

# Seções das configurações: (âncora em configuracoes.html, nome, linha de apoio). Usadas no menu da engrenagem do
# perfil e nas abas da própria tela de configurações.
CONFIGURACOES = [
    ("dados", "Dados pessoais", "Nascimento, altura e peso"),
    ("contato", "Contato", "E-mail e telefone"),
    ("testes", "Testes físicos", "Vídeos, quem vê e destaques"),
    ("conta", "Conta", "Senha e sair"),
]

# "+" do botão Publicar.
MAIS = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">'
    '<path d="M12 5v14M5 12h14"/></svg>'
)


def menu(atual: str) -> str:
    """Menu principal, com o item 'atual' marcado."""
    links = [tag("a", texto, href=href, aria_current="page" if chave == atual else None) for chave, texto, href in ITENS]
    publicar = tag("button", MAIS + "Publicar", type="button", id="publicar", classe="publicar", title="Publicar foto ou vídeo",
                   aria_haspopup="dialog")
    # A janela do Publicar vem junto do menu; a tela precisa carregar comum/publicar.js (ver comum/publicar.py).
    return tag("nav", *links, publicar, classe="menu", aria_label="Principal") + "\n" + janela()


def base(largura: str) -> list:
    """Regras comuns: cores, página, menu e a coluna .app com a largura dada. A tela soma as suas depois."""
    return [
        regra(":root", **CORES, **{"--largura": largura}),
        regra("*", box_sizing="border-box"),
        regra(
            "body",
            margin="0",
            min_height="100vh",
            background="var(--papel)",
            color="var(--tinta)",
            font="16px/1.5 var(--texto)",
            display="flex",
            flex_direction="column",
        ),
        # ---------- Menu ----------
        regra(
            ".menu",
            position="sticky",
            top="0",
            z_index="10",
            display="flex",
            justify_content="center",
            align_items="center",
            gap="44px",
            background="var(--papel)",
            border_bottom="2px solid var(--linha)",
            padding="0 24px",
        ),
        regra(
            ".menu a",
            color="var(--suave)",
            text_decoration="none",
            font="700 1rem/1 var(--titulo)",
            letter_spacing=".18em",
            text_transform="uppercase",
            padding="24px 0 20px",
            margin_bottom="-2px",  # o sublinhado do link atual fica por cima da linha da barra
            border_bottom="2px solid transparent",
        ),
        regra(".menu a:hover", color="var(--tinta)"),
        regra(".menu a[aria-current]", color="var(--tinta)", border_color="var(--argila)"),
        # Publicar: o único botão cheio do menu, na cor de acento
        regra(
            ".publicar",
            display="inline-flex",
            align_items="center",
            gap="8px",
            border="0",
            border_radius="0",
            background="var(--argila)",
            color="#fff",
            cursor="pointer",
            padding="0 20px",
            min_height="44px",
            font="700 1rem/1 var(--titulo)",
            letter_spacing=".16em",
            text_transform="uppercase",
            transition="background .15s",
        ),
        regra(".publicar svg", width="18px", height="18px", flex="none"),
        regra(".publicar:hover", background="var(--tinta)"),
        regra(".menu a:focus-visible, .publicar:focus-visible", outline="3px solid var(--verde)", outline_offset="3px"),
        # ---------- App: a coluna do meio, com contorno dos lados até o fim da tela ----------
        regra(
            ".app",
            flex="1",
            width="100%",
            max_width="var(--largura)",
            margin="0 auto",
            border_left="2px solid var(--argila)",
            border_right="2px solid var(--argila)",
        ),
        regra("[hidden]", display="none !important"),
        *regras(),  # janela do Publicar
        media(
            CELULAR,
            *regras_celular(),
            regra("body", padding_bottom="58px"),  # espaço para o menu do rodapé
            regra(".app", border="0"),  # no celular o app já ocupa a tela toda
            regra(
                ".menu",
                position="fixed",
                top="auto",  # desfaz o top: 0 da barra do computador, senão o menu cobre a tela toda
                left="0",
                right="0",
                bottom="0",
                margin="0",
                gap="0",
                border_top="2px solid var(--linha)",
                border_bottom="0",
                padding="0 0 env(safe-area-inset-bottom)",
            ),
            regra(
                ".menu a",
                flex="1",
                text_align="center",
                min_height="56px",
                padding="18px 0 0",
                border_bottom="0",
                border_top="2px solid transparent",
                margin="-2px 0 0",
                font="600 .88rem/1.2 var(--texto)",
                letter_spacing="0",
                text_transform="none",
            ),
            regra(".menu a[aria-current]", border_color="var(--argila)"),
            regra(
                ".publicar",
                flex="1",
                justify_content="center",
                gap="6px",
                min_height="56px",
                margin="-2px 0 0",
                padding="0",
                border_top="2px solid transparent",
                background="none",
                color="var(--argila)",
                font="700 .88rem/1.2 var(--texto)",
                letter_spacing="0",
                text_transform="none",
            ),
            regra(".publicar svg", width="16px", height="16px"),
            regra(".publicar:hover", background="none"),
        ),
    ]
