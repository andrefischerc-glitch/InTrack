"""Janela do botão Publicar (no menu de todas as telas de dentro): legenda e uma foto ou vídeo opcional.

  janela()   o HTML, que comum/app.py põe logo depois do menu
  regras()   o CSS, que entra no base() de comum/app.py
O envio fica em comum/publicar.js (que toda tela com o menu precisa carregar): o arquivo vai para o bucket "posts" e a
publicação para a tabela posts (supabase/schema.sql). Depois de publicar, a pessoa vai para o próprio perfil.
As regras ficam todas dentro de .publicar-janela, para não se misturar com as da tela que está atrás.
"""
from codigos.comum.estilo import regra
from codigos.comum.montar import tag
from codigos.comum.partes import SETA

ROTULO = "700 .74rem/1 var(--titulo)"
MAX_TEXTO = 2200
ACEITOS = "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"


def janela() -> str:
    midia = tag(
        "div",
        tag("img", id="publicar-foto", alt="Prévia da foto", hidden=True),
        tag("video", "", id="publicar-video", controls=True, playsinline=True, muted=True, hidden=True),
        tag(
            "div",
            tag("button", "Adicionar foto ou vídeo", type="button", id="publicar-escolher", classe="pj-secundario"),
            tag("button", "Remover", type="button", id="publicar-remover", classe="pj-texto", hidden=True),
            classe="pj-linha",
        ),
        tag("input", type="file", id="publicar-arquivo", accept=ACEITOS, hidden=True),
        tag("p", "Foto (JPG, PNG ou WebP) até 10 MB ou vídeo (MP4, WebM ou MOV) até 50 MB.", classe="pj-dica"),
        classe="pj-midia",
    )
    form = tag(
        "form",
        tag(
            "div",
            tag("h2", "Nova publicação", id="publicar-titulo", tabindex="-1"),
            tag("button", "Cancelar", type="button", id="publicar-fechar", classe="pj-texto"),
            classe="pj-topo",
        ),
        tag("label", "Legenda", para="publicar-texto"),
        tag("textarea", "", id="publicar-texto", name="texto", rows=4, maxlength=MAX_TEXTO,
            placeholder="Conte como foi o treino, o jogo ou o teste…"),
        tag("p", f"0/{MAX_TEXTO}", id="publicar-contador", classe="pj-dica pj-contador", aria_live="polite"),
        midia,
        tag("p", "", id="publicar-aviso", classe="pj-aviso", role="alert", hidden=True),
        tag("button", "Publicar", SETA, type="submit", classe="pj-principal"),
        id="form-publicar", novalidate=True,
    )
    return tag("dialog", form, id="publicar-janela", classe="publicar-janela", aria_labelledby="publicar-titulo")


def regras() -> list:
    j = ".publicar-janela"
    return [
        regra(f"body:has({j}[open])", overflow="hidden"),
        regra(
            j,
            width="min(560px, calc(100% - 32px))",
            max_height="calc(100dvh - 48px)",
            padding="0",
            border="2px solid var(--tinta)",
            background="var(--papel)",
            color="var(--tinta)",
            overflow_y="auto",
            overscroll_behavior="contain",
        ),
        regra(f"{j}::backdrop", background="rgba(20, 32, 27, .6)"),
        regra(f"{j} form", padding="30px 32px 32px"),
        regra(f"{j} .pj-topo", display="flex", justify_content="space-between", align_items="baseline", gap="16px", margin_bottom="22px"),
        regra(f"{j} h2", margin="0", font="700 2rem/1.05 var(--titulo)", text_transform="uppercase", letter_spacing=".01em"),
        regra(f"{j} h2:focus", outline="none"),
        regra(
            f"{j} label",
            display="block",
            margin="0 0 4px",
            font=ROTULO,
            letter_spacing=".2em",
            text_transform="uppercase",
            color="var(--suave)",
        ),
        regra(
            f"{j} textarea",
            display="block",
            width="100%",
            font="inherit",
            font_size="1.05rem",
            line_height="1.45",
            color="var(--tinta)",
            background="transparent",
            border="0",
            border_bottom="2px solid var(--linha)",
            border_radius="0",
            padding="8px 0 9px",
            resize="vertical",
        ),
        regra(f"{j} textarea::placeholder", color="#9aa19c"),
        regra(f"{j} textarea:focus", outline="none", border_color="var(--argila)"),
        regra(f"{j} .pj-dica", margin="6px 0 0", color="var(--suave)", font_size=".85rem"),
        regra(f"{j} .pj-contador", text_align="right", font_variant_numeric="tabular-nums"),
        regra(f"{j} .pj-midia", margin="18px 0 22px"),
        regra(f"{j} .pj-midia img, {j} .pj-midia video", display="block", width="100%", max_height="46dvh", object_fit="contain", background="#000", margin_bottom="12px"),
        regra(f"{j} .pj-linha", display="flex", align_items="center", gap="20px"),
        regra(
            f"{j} .pj-secundario",
            border="2px solid var(--tinta)",
            border_radius="0",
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
        regra(f"{j} .pj-secundario:hover", background="var(--tinta)", color="var(--papel)"),
        regra(
            f"{j} .pj-texto",
            border="0",
            background="none",
            padding="12px 0",
            min_height="0",
            cursor="pointer",
            color="var(--verde)",
            font="600 .95rem/1 var(--texto)",
            letter_spacing="0",
            text_transform="none",
            text_decoration="underline",
            text_underline_offset="3px",
        ),
        regra(f"{j} .pj-aviso", margin="0 0 16px", color="#b3261e", font_weight="600"),
        regra(
            f"{j} .pj-principal",
            width="100%",
            display="flex",
            justify_content="space-between",
            align_items="center",
            cursor="pointer",
            border="0",
            border_radius="0",
            background="var(--tinta)",
            color="var(--papel)",
            padding="0 22px",
            min_height="58px",
            font="700 1.15rem/1 var(--titulo)",
            letter_spacing=".16em",
            text_transform="uppercase",
            transition="background .15s",
        ),
        regra(f"{j} .pj-principal svg", width="26px", height="14px", transition="transform .2s"),
        regra(f"{j} .pj-principal:hover", background="var(--argila)"),
        regra(f"{j} .pj-principal:hover svg", transform="translateX(5px)"),
        regra(f"{j} .pj-principal:disabled", opacity=".6", cursor="wait"),
        regra(f"{j} button:focus-visible, {j} textarea:focus-visible", outline="3px solid var(--verde)", outline_offset="3px"),
    ]


def regras_celular() -> list:
    """No celular: folha que sobe do rodapé, fonte de texto e cantos arredondados (como o Editar perfil)."""
    j = ".publicar-janela"
    return [
        regra(j, width="100%", max_width="100%", max_height="92dvh", margin="auto 0 0", border="0", border_radius="26px 26px 0 0"),
        regra(f"{j} form", padding="26px 22px calc(30px + env(safe-area-inset-bottom))"),
        regra(f"{j} h2", font="700 1.5rem/1.1 var(--texto)", text_transform="none", letter_spacing="0"),
        regra(f"{j} label", font="600 .88rem/1.2 var(--texto)", letter_spacing="0", text_transform="none", color="var(--tinta)", margin_bottom="6px"),
        regra(f"{j} textarea", border="2px solid var(--linha)", border_radius="12px", padding="12px 14px"),
        regra(f"{j} .pj-midia img, {j} .pj-midia video", border_radius="12px"),
        regra(f"{j} .pj-secundario", border_radius="12px", font="600 .95rem/1 var(--texto)", letter_spacing="0", text_transform="none"),
        regra(f"{j} .pj-principal", justify_content="center", border_radius="12px", min_height="50px", font="700 1.05rem/1 var(--texto)", letter_spacing="0", text_transform="none"),
        regra(f"{j} .pj-principal svg", display="none"),
    ]
