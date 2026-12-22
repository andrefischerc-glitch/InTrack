"""Tela de login (site/conta/login.html). Usa o mesmo visual do cadastro."""
from codigos.conta.cadastro.estilo import CSS
from codigos.conta.cadastro.pagina import SETA, campo, campo_senha, ilustracao
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag

TITULO = "Entrar · InTrack"
DESTINO = "site/conta/login.html"
ESTILO = "cadastro"  # usa o mesmo visual do cadastro
SCRIPTS = ["comum/supabase.js", "conta/login/login.js"]


def formulario() -> str:
    return tag(
        "form",
        tag("h1", "Entrar"),
        tag("p", "Que bom te ver de novo. Entre para medir seus saltos.", classe="apoio"),
        campo("E-mail", "email", type="email", autocomplete="email", placeholder="voce@exemplo.com"),
        campo_senha(autocompletar="current-password", dica="Sua senha", minimo=None),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Entrar", SETA, classe="enviar", type="submit"),
        tag("p", 'Ainda não tem conta? <a href="cadastro.html">Criar conta</a>', classe="entrar"),
        id="login", novalidate=True,
    )


def gerar() -> str:
    corpo = ilustracao() + "\n" + tag("main", formulario(), classe="formulario")
    return documento(
        TITULO, corpo, origem="codigos/conta/login/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
