"""Pedaços das telas de conta (cadastro e login): campos e a ilustração com o slogan."""
from codigos.comum.montar import tag


def campo(rotulo: str, id: str, **atributos) -> str:
    """Rótulo + campo de texto, com o mesmo id e name."""
    return tag("div", tag("label", rotulo, para=id), tag("input", id=id, name=id, **atributos, required=True), classe="campo")


def campo_senha(autocompletar: str = "new-password", dica: str = "Mínimo de 8 caracteres", minimo: int | None = 8) -> str:
    entrada = tag(
        "input", id="senha", name="senha", type="password", autocomplete=autocompletar,
        minlength=minimo, placeholder=dica, required=True,
    )
    mostrar = tag("button", "Mostrar", type="button", id="ver", aria_controls="senha", aria_pressed="false")
    return tag(
        "div",
        tag("label", "Senha", para="senha"),
        tag("div", entrada, mostrar, classe="senha"),
        classe="campo",
    )


def ilustracao() -> str:
    """Lado esquerdo: a imagem em imagens/cena.png. O nome da marca já aparece nela; embaixo vai o slogan."""
    imagem = tag(
        "img", classe="arte", src="../imagens/cena.png", width=960, height=1042,
        alt="Silhuetas de atletas de tênis, vôlei, futebol e basquete ligadas pela trajetória de uma bola, "
            "ao lado de uma régua de salto vertical.",
    )
    frase = tag(
        "p",
        tag("span", "O próximo nível"), " ", tag("span", "começa aqui.", classe="fecho"),
        classe="frase",
    )
    return tag("aside", imagem, tag("div", "InTrack", classe="marca"), frase, classe="pista")
