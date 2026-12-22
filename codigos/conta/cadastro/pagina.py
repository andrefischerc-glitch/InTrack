"""Tela de cadastro (site/conta/cadastro.html)."""
from codigos.conta.cadastro.estilo import CSS
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag

TITULO = "Criar conta · InTrack"
DESTINO = "site/conta/cadastro.html"
ESTILO = "cadastro"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/cadastro.css
SCRIPTS = ["comum/supabase.js", "conta/cadastro/cadastro.js"]  # caminhos em codigos/, copiados para site/scripts/

ESPORTES = ["Basquete", "Vôlei", "Atletismo", "Futebol", "Handebol", "Crossfit", "Outro"]


def campo(rotulo: str, id: str, **atributos) -> str:
    """Rótulo + campo de texto, com o mesmo id e name."""
    return tag("div", tag("label", rotulo, para=id), tag("input", id=id, name=id, **atributos, required=True), classe="campo")


def campo_usuario() -> str:
    entrada = tag("input", id="usuario", name="usuario", autocomplete="username", placeholder="seunome", required=True)
    return tag(
        "div",
        tag("label", "Nome de usuário", para="usuario"),
        tag("div", tag("span", "@"), entrada, classe="usuario"),
        classe="campo",
    )


def campo_esporte() -> str:
    opcoes = [tag("option", "Escolha", value="", selected=True, disabled=True)] + [tag("option", e) for e in ESPORTES]
    return tag(
        "div",
        tag("label", "Esporte", para="esporte"),
        tag("select", *opcoes, id="esporte", name="esporte", required=True),
        classe="campo",
    )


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


def termos() -> str:
    texto = (
        'Li e aceito os <a href="#">termos de uso</a> e a '
        '<a href="#">política de privacidade</a>.'
    )
    return tag(
        "div",
        tag("input", id="aceito", type="checkbox", required=True),
        tag("label", texto, para="aceito"),
        classe="termos",
    )


SETA = (
    '<svg viewBox="0 0 26 14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
    '<path d="M0 7h24M18 1l6 6-6 6"/></svg>'
)


def formulario() -> str:
    return tag(
        "form",
        tag("h1", "Criar conta"),
        tag("p", "Monte seu perfil de atleta e acompanhe a evolução de cada salto.", classe="apoio"),
        campo("Nome completo", "nome", autocomplete="name", placeholder="Como você é conhecido na quadra"),
        campo_usuario(),
        campo("E-mail", "email", type="email", autocomplete="email", placeholder="voce@exemplo.com"),
        tag(
            "div",
            campo_esporte(),
            campo("Nascimento", "nascimento", type="date", autocomplete="bday"),
            classe="duas",
        ),
        campo_senha(),
        termos(),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Criar conta", SETA, classe="enviar", type="submit"),
        tag("p", 'Já tem conta? <a href="login.html">Entrar</a>', classe="entrar"),
        id="cadastro", novalidate=True,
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


def gerar() -> str:
    # TEMPORÁRIO: atalho para os testes físicos enquanto o site não tem menu. Apagar esta linha depois.
    atalho = tag("a", "Testes físicos", SETA, href="../testes-fisicos/salto.html", classe="atalho")
    corpo = ilustracao() + "\n" + tag("main", formulario(), classe="formulario") + "\n" + atalho
    return documento(
        TITULO, corpo, origem="codigos/conta/cadastro/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
