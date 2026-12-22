"""Tela de cadastro (site/conta/cadastro.html)."""
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.comum.partes import ESPORTES, OUTRO, SETA
from codigos.conta.estilo import CSS
from codigos.conta.partes import campo, campo_senha, ilustracao

TITULO = "Criar conta · InTrack"
DESTINO = "site/conta/cadastro.html"
ESTILO = "conta"  # visual das telas de conta: codigos/conta/estilo.py, gerado em site/estilos/conta.css
SCRIPTS = ["comum/supabase.js", "conta/cadastro/cadastro.js"]  # caminhos em codigos/, copiados para site/scripts/


def campo_usuario() -> str:
    entrada = tag("input", id="usuario", name="usuario", autocomplete="username", placeholder="seunome", required=True)
    return tag(
        "div",
        tag("label", "Nome de usuário", para="usuario"),
        tag("div", tag("span", "@"), entrada, classe="usuario"),
        classe="campo",
    )


def campo_esporte() -> str:
    opcoes = [tag("option", "Escolha", value="", selected=True, disabled=True)] + [tag("option", e) for e in ESPORTES + [OUTRO]]
    return tag(
        "div",
        tag("label", "Esporte", para="esporte"),
        tag("select", *opcoes, id="esporte", name="esporte", required=True),
        classe="campo",
    )


def campo_outro() -> str:
    """'Qual esporte?': só aparece (e só é obrigatório) quando a pessoa escolhe "Outro". cadastro.js mostra e esconde."""
    entrada = tag("input", id="esporte_outro", name="esporte_outro", maxlength=40, placeholder="Ex.: Remo", required=True, disabled=True)
    return tag("div", tag("label", "Qual esporte?", para="esporte_outro"), entrada, classe="campo", id="campo-outro", hidden=True)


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
        campo_outro(),
        campo_senha(),
        termos(),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Criar conta", SETA, classe="enviar", type="submit"),
        tag("p", 'Já tem conta? <a href="login.html">Entrar</a>', classe="entrar"),
        id="cadastro", novalidate=True,
    )


def gerar() -> str:
    # TEMPORÁRIO: atalho para os testes físicos enquanto o site não tem menu. Apagar esta linha depois.
    atalho = tag("a", "Testes físicos", SETA, href="../testes-fisicos/salto.html", classe="atalho")
    corpo = ilustracao() + "\n" + tag("main", formulario(), classe="formulario") + "\n" + atalho
    return documento(
        TITULO, corpo, origem="codigos/conta/cadastro/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
