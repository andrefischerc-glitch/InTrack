"""Estilo da página de perfil (CSS escrito em Python).

Mesmas regras do cadastro e do guia de estilo (docs/guia-de-estilo.html): papel em vez de branco, tinta em vez de preto,
argila como único acento, verde só para o que é clicável em texto, títulos condensados em maiúsculas, linhas em vez de
caixas no computador, cantos arredondados só no celular, bordas de 2px e nenhuma sombra ou degradê.
"""
from codigos.comum.estilo import css, media, regra

# Recortes da ilustração (imagens/cena.png, 960 × 1042) usados como fotos de exemplo nas publicações.
# Cada um: centro do recorte (fração da largura e da altura) e zoom (quantas larguras de quadro a imagem ocupa).
RECORTES = {
    1: (0.65, 0.21, 3),    # vôlei: o ataque
    2: (0.15, 0.17, 3),    # tênis
    3: (0.15, 0.72, 3),    # futebol
    4: (0.82, 0.80, 3),    # basquete
    5: (0.35, 0.40, 2.2),  # a trajetória da bola
    6: (0.50, 0.50, 1),    # a cena inteira
    7: (0.58, 0.12, 4),    # mão e bola de vôlei
    8: (0.20, 0.73, 5),    # o chute
    9: (0.75, 0.60, 2.5),  # o arremesso
}
PROPORCAO = 1042 / 960


def _posicao(centro: float, zoom: float) -> str:
    """Posição em % que deixa o ponto 'centro' da imagem no meio do quadro."""
    if zoom <= 1:
        return "50%"
    return f"{max(0, min(100, (centro * zoom - 0.5) / (zoom - 1) * 100)):.1f}%"


def recortes() -> list:
    regras = []
    for numero, (cx, cy, zoom) in RECORTES.items():
        if zoom <= 1:
            regras.append(regra(f".recorte-{numero}", background_size="cover", background_position="center"))
        else:
            altura = zoom * PROPORCAO
            regras.append(regra(
                f".recorte-{numero}",
                background_size=f"{zoom * 100:.0f}% auto",
                background_position=f"{_posicao(cx, zoom)} {_posicao(cy, altura)}",
            ))
    return regras


ROTULO = "700 .74rem/1 var(--titulo)"  # rótulo do guia: condensado, maiúsculas, espaçado

CSS = css(
    regra(
        ":root",
        **{"--argila": "#c4492a", "--tinta": "#14201b", "--papel": "#ffffff", "--linha": "#d9dcda", "--suave": "#5d675f", "--verde": "#0b6b4f", "--pista": "#c4391d", "--titulo": "\"Bahnschrift\", \"Arial Narrow\", \"Helvetica Neue Condensed\", \"Roboto Condensed\", sans-serif", "--texto": "\"Segoe UI\", \"Helvetica Neue\", Roboto, Arial, sans-serif"},
    ),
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
    # No computador o perfil é uma coluna só, no meio da tela (como um feed): menu em cima e, embaixo, o app (banner e folha).
    # --largura é a largura dessa coluna; o banner tem a mesma largura.
    regra(":root", **{"--largura": "640px"}),
    # ---------- Menu: barra fixa no topo, centralizada, com o botão Publicar no fim ----------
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
    # Publicar: o único botão cheio do menu, na cor de acento
    regra(
        ".publicar",
        display="inline-flex",
        align_items="center",
        gap="8px",
        border="0",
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
    regra(".menu a:hover", color="var(--tinta)"),
    regra(".menu a[aria-current]", color="var(--tinta)", border_color="var(--argila)"),
    # ---------- Pista: só o banner ----------
    # O app: coluna central com contorno na cor de acento dos lados, que vai até o fim da tela e o separa do resto.
    regra(
        ".app",
        flex="1",
        width="100%",
        max_width="var(--largura)",
        margin="0 auto",
        border_left="2px solid var(--argila)",
        border_right="2px solid var(--argila)",
    ),
    regra(".pista", background="var(--pista)"),
    # Banner deitado (2 × 1, o mesmo recorte do envio), cortado pelo centro em vez de esticado.
    regra(".pista .arte", display="block", width="100%", aspect_ratio="2 / 1", object_fit="cover"),
    # ---------- Folha ----------
    regra(".folha", padding="24px 24px 56px", min_width="0"),
    # Topo da folha: foto de perfil (círculo) à esquerda e o lápis de editar à direita
    regra(".topo-perfil", display="flex", justify_content="space-between", align_items="flex-start", margin_bottom="20px"),
    regra(
        ".avatar",
        flex="none",
        width="104px",
        height="104px",
        border_radius="50%",
        overflow="hidden",
        background="var(--linha)",
        color="var(--tinta)",
        display="grid",
        place_items="center",
        font="700 2.4rem/1 var(--titulo)",
        text_transform="uppercase",
    ),
    regra(".avatar img", width="100%", height="100%", object_fit="cover", display="block"),
    regra(
        ".icone",
        flex="none",
        width="44px",
        height="44px",
        padding="0",
        border="2px solid var(--tinta)",
        border_radius="50%",
        background="transparent",
        color="var(--tinta)",
        display="grid",
        place_items="center",
        cursor="pointer",
        transition="background .15s, color .15s",
    ),
    regra(".icone svg", width="20px", height="20px"),
    regra(".icone:hover", background="var(--tinta)", color="var(--papel)"),
    # Quem é
    regra(".arroba", margin="0", font="700 2.6rem/1 var(--titulo)", letter_spacing=".01em"),
    regra(".arroba span", color="var(--argila)"),
    regra(".nome", margin="6px 0 0", font="600 1rem/1.3 var(--texto)", color="var(--tinta)"),  # nome real, pequeno, embaixo do @
    regra(
        ".meta",
        margin="12px 0 0",
        font=ROTULO,
        letter_spacing=".2em",
        text_transform="uppercase",
        color="var(--suave)",
    ),
    regra(".bio", margin="16px 0 0", max_width="52ch"),
    regra(
        ".numeros",
        margin="20px 0 30px",
        padding="12px 0",
        border_top="2px solid var(--linha)",
        border_bottom="2px solid var(--linha)",
        color="var(--suave)",
        display="flex",
        flex_wrap="wrap",
        gap="6px 20px",
    ),
    regra(".numeros span", white_space="nowrap"),
    regra(".numeros b", color="var(--tinta)", font="700 1.25rem/1 var(--titulo)"),
    # Botão principal: o mesmo do cadastro (tinta, texto à esquerda, seta à direita)
    regra(
        ".principal",
        width="100%",
        display="flex",
        justify_content="space-between",
        align_items="center",
        cursor="pointer",
        border="0",
        background="var(--tinta)",
        color="var(--papel)",
        padding="0 22px",
        min_height="58px",
        font="700 1.15rem/1 var(--titulo)",
        letter_spacing=".16em",
        text_transform="uppercase",
        transition="background .15s, transform .15s",
    ),
    regra(".principal svg", width="26px", height="14px", transition="transform .2s"),
    regra(".principal:hover", background="var(--argila)"),
    regra(".principal:hover svg", transform="translateX(5px)"),
    regra(".principal:active", transform="translateY(1px)"),
    regra(".apoio", margin="16px 0 0", color="var(--suave)", font_size=".92rem"),
    regra(".apoio a", color="var(--verde)", font_weight="600", text_underline_offset="3px"),
    # Recordes: uma tabela de placar, com linhas e sem caixas
    regra(".recordes", margin_top="48px"),
    regra("h2[id]", scroll_margin_top="80px"),  # ao abrir perfil.html#recordes, o título não fica embaixo do menu
    regra(
        "h2",
        margin="0 0 12px",
        font="700 2rem/1.05 var(--titulo)",
        text_transform="uppercase",
        letter_spacing=".01em",
    ),
    regra("table", width="100%", border_collapse="collapse"),
    regra(
        "thead th",
        text_align="left",
        font="700 .72rem/1 var(--titulo)",
        letter_spacing=".18em",
        text_transform="uppercase",
        color="var(--suave)",
        padding="0 12px 12px 0",
        border_bottom="2px solid var(--tinta)",
    ),
    regra("tbody th, tbody td", padding="16px 12px 16px 0", border_bottom="2px solid var(--linha)", vertical_align="baseline"),
    regra("tbody th", text_align="left", font_weight="600"),
    regra("tbody strong", font="700 2.6rem/1 var(--titulo)", font_variant_numeric="tabular-nums"),
    regra("tbody small", font_size="1rem", font_weight="700", color="var(--argila)", margin_left="4px"),
    regra(".data", color="var(--suave)", white_space="nowrap"),
    regra("thead th:last-child, .data", text_align="right", padding_right="0"),
    # Publicações
    regra(".publicacoes", margin_top="48px"),
    regra(".abas", display="flex", gap="30px", border_bottom="2px solid var(--linha)", margin_bottom="12px"),
    regra(
        ".abas button",
        border="0",
        background="none",
        cursor="pointer",
        padding="12px 0 10px",
        margin_bottom="-2px",
        border_bottom="2px solid transparent",
        font="700 .8rem/1 var(--titulo)",
        letter_spacing=".2em",
        text_transform="uppercase",
        color="var(--suave)",
    ),
    regra(".abas button:hover", color="var(--tinta)"),
    regra(".abas [aria-selected=true]", color="var(--tinta)", border_color="var(--argila)"),
    regra(".grade", display="grid", grid_template_columns="repeat(3, 1fr)", gap="4px"),
    regra(
        ".quadro",
        position="relative",
        aspect_ratio="1",
        background_color="var(--pista)",
        background_image="url(\"../imagens/cena.png\")",
        background_repeat="no-repeat",
        transition="opacity .15s",
    ),
    regra(".quadro:hover", opacity=".85"),
    *recortes(),
    regra(
        ".duracao",
        position="absolute",
        left="12px",
        bottom="12px",
        color="#fff",
        font=ROTULO,
        letter_spacing=".12em",
    ),
    regra(
        "button:focus-visible, a:focus-visible, .editar input:focus-visible, .editar select:focus-visible, .editar textarea:focus-visible",
        outline="3px solid var(--verde)",
        outline_offset="3px",
    ),
    # Enquanto perfil.js não carrega os dados, nome, banner e apresentação ficam escondidos (sem piscar o exemplo).
    regra(".pista[aria-busy=true] .arte, .apresentacao[aria-busy=true] > :not(.numeros)", visibility="hidden"),
    regra("[hidden]", display="none !important"),
    # ---------- Editar perfil: janela por cima da página, com os campos do cadastro ----------
    regra("body:has(.editar[open])", overflow="hidden"),  # a página de trás não rola junto
    regra(
        ".editar",
        width="min(560px, calc(100% - 32px))",
        max_height="calc(100dvh - 48px)",
        padding="0",
        border="2px solid var(--tinta)",
        background="var(--papel)",
        color="var(--tinta)",
        overflow_y="auto",
        overscroll_behavior="contain",
    ),
    regra(".editar::backdrop", background="rgba(20, 32, 27, .6)"),
    regra(".editar form", padding="30px 32px 32px"),
    regra(".editar-topo", display="flex", justify_content="space-between", align_items="baseline", gap="16px", margin_bottom="26px"),
    regra(".editar h2", margin="0"),
    regra(".editar h2:focus", outline="none"),
    regra(
        ".texto",
        border="0",
        background="none",
        padding="12px 0",
        cursor="pointer",
        color="var(--verde)",
        font="600 .95rem/1 var(--texto)",
        text_decoration="underline",
        text_underline_offset="3px",
    ),
    regra(
        ".editar label, .editar .rotulo",
        display="block",
        margin="0 0 4px",
        font=ROTULO,
        letter_spacing=".2em",
        text_transform="uppercase",
        color="var(--suave)",
    ),
    regra(".campo, .banner-campo", margin_bottom="20px"),
    regra(
        ".editar input, .editar select, .editar textarea",
        width="100%",
        font="inherit",
        font_size="1.05rem",
        color="var(--tinta)",
        background="transparent",
        border="0",
        border_bottom="2px solid var(--linha)",
        border_radius="0",
        padding="8px 0 9px",
        min_height="44px",
        transition="border-color .15s",
    ),
    regra(".editar input::placeholder", color="#9aa19c"),
    regra(".editar textarea", resize="vertical", line_height="1.45"),
    regra(".editar input:focus, .editar select:focus, .editar textarea:focus", outline="none", border_color="var(--argila)"),
    regra(
        ".editar select",
        appearance="none",
        cursor="pointer",
        background="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9'%3E%3Cpath d='M1 1.5l6 6 6-6' fill='none' stroke='%2314201b' stroke-width='2'/%3E%3C/svg%3E\") right 2px center no-repeat",
    ),
    regra(".duas", display="grid", grid_template_columns="1fr 1fr", gap="20px"),
    regra(".usuario", display="flex", align_items="baseline", border_bottom="2px solid var(--linha)", transition="border-color .15s"),
    regra(".usuario:focus-within", border_color="var(--argila)"),
    regra(".usuario span", color="var(--argila)", font_weight="700", font_size="1.05rem", padding_right="2px"),
    regra(".editar .usuario input", border="0"),
    regra(".editar .usuario input:focus-visible", outline="none"),
    regra(".dica", margin="6px 0 0", color="var(--suave)", font_size=".85rem"),
    regra(".contador", text_align="right", font_variant_numeric="tabular-nums"),
    regra(
        ".banner-previa",
        display="block",
        width="100%",
        aspect_ratio="2 / 1",
        object_fit="cover",
        background="var(--pista)",
        margin_top="6px",
    ),
    regra(".banner-acoes", display="flex", align_items="center", gap="20px", margin_top="12px"),
    regra(
        ".secundario",
        border="2px solid var(--tinta)",
        background="transparent",
        color="var(--tinta)",
        cursor="pointer",
        padding="0 16px",
        min_height="44px",
        font="700 .8rem/1 var(--titulo)",
        letter_spacing=".16em",
        text_transform="uppercase",
        transition="background .15s, color .15s",
    ),
    regra(".secundario:hover", background="var(--tinta)", color="var(--papel)"),
    regra(".foto-linha", display="flex", align_items="center", gap="20px", margin_top="6px"),
    regra(".foto-linha .avatar", width="88px", height="88px", font_size="2rem"),
    regra(".foto-linha .banner-acoes", margin_top="0"),
    # Recordes na janela de editar: um grupo com linha em cima, como as seções da página
    regra(".recordes-campos", margin="30px 0 20px", padding="20px 0 0", border="0", border_top="2px solid var(--linha)", min_width="0"),
    regra(
        ".recordes-campos legend",
        padding="0 12px 0 0",
        font="700 1.25rem/1 var(--titulo)",
        text_transform="uppercase",
        letter_spacing=".01em",
    ),
    regra(".recordes-campos > .dica", margin="0 0 16px"),
    regra(".aviso", margin="0 0 16px", color="#b3261e", font_weight="600"),
    regra(".principal:disabled", opacity=".6", cursor="wait"),
    media(
        "(max-width: 820px)",
        # Celular: o banner em cima, a folha sobe sobre ele e o menu vai para o rodapé.
        regra("body", padding_bottom="58px"),
        regra(".app", border="0"),  # no celular o app já ocupa a tela toda
        regra(
            ".folha",
            position="relative",
            background="var(--papel)",
            border_radius="26px 26px 0 0",
            margin_top="-30px",
            padding="30px 22px 44px",
        ),
        regra(
            ".menu",
            position="fixed",
            z_index="10",
            top="auto",  # desfaz o top: 0 da barra do computador, senão o menu cobre a tela toda
            left="0",
            right="0",
            bottom="0",
            margin="0",
            gap="0",
            background="var(--papel)",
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
        # No celular os títulos passam para a fonte de texto, em caixa normal (regra do guia).
        regra(".arroba", font="700 2rem/1.1 var(--texto)"),
        regra(".meta", font="600 .88rem/1.4 var(--texto)", letter_spacing="0", text_transform="none"),
        regra(".numeros", column_gap="16px"),
        regra(".numeros b", font="700 1.1rem/1 var(--texto)"),
        regra(
            ".principal",
            justify_content="center",
            border_radius="12px",
            min_height="50px",
            font="700 1.05rem/1 var(--texto)",
            letter_spacing="0",
            text_transform="none",
        ),
        regra(".principal svg", display="none"),
        regra("h2", font="700 1.5rem/1.1 var(--texto)", text_transform="none", letter_spacing="0"),
        regra(".recordes, .publicacoes", margin_top="30px"),
        regra("thead th", font="600 .85rem/1.2 var(--texto)", letter_spacing="0", text_transform="none"),
        regra("tbody strong", font_size="2rem"),
        regra(
            ".abas button",
            font="600 .95rem/1.2 var(--texto)",
            letter_spacing="0",
            text_transform="none",
            min_height="44px",
        ),
        regra(".grade", gap="2px", margin="0 -22px"),
        # Editar perfil no celular: folha que sobe do rodapé, com campos em caixa arredondada (como no cadastro).
        regra(
            ".editar",
            width="100%",
            max_width="100%",
            max_height="92dvh",
            margin="auto 0 0",
            border="0",
            border_radius="26px 26px 0 0",
        ),
        regra(".editar form", padding="26px 22px calc(30px + env(safe-area-inset-bottom))"),
        regra(".editar-topo", margin_bottom="20px"),
        regra(
            ".editar label, .editar .rotulo",
            font="600 .88rem/1.2 var(--texto)",
            letter_spacing="0",
            text_transform="none",
            color="var(--tinta)",
            margin_bottom="6px",
        ),
        regra(
            ".editar input, .editar select, .editar textarea, .usuario",
            border="2px solid var(--linha)",
            border_radius="12px",
            padding="0 14px",
            min_height="50px",
        ),
        regra(".editar textarea", padding="12px 14px"),
        regra(".usuario", align_items="center"),
        regra(".editar .usuario input", border="0", padding="0 0 0 2px", min_height="46px"),
        regra(".editar select", background_position="right 14px center", padding_right="38px"),
        regra(".banner-previa", border_radius="12px"),
        regra(".avatar", width="88px", height="88px", font="700 2rem/1 var(--texto)"),
        regra(".foto-linha .avatar", width="76px", height="76px", font_size="1.7rem"),
        regra(".recordes-campos legend", font="700 1.2rem/1.1 var(--texto)", text_transform="none", letter_spacing="0"),
        regra(".secundario", border_radius="12px", font="600 .95rem/1 var(--texto)", letter_spacing="0", text_transform="none"),
        regra(".duracao", left="6px", bottom="6px"),
    ),
    media(
        "(max-width: 360px)",
        regra("tbody th", font_size=".92rem"),
        regra(".recordes-campos .duas", grid_template_columns="1fr"),  # número e data um embaixo do outro
    ),
    media(
        "(prefers-reduced-motion: reduce)",
        regra("*", transition="none !important"),
    ),
)
