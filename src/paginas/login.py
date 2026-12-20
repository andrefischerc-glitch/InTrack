"""Tela de login (login/login.html). Usa o mesmo visual do cadastro."""
from src.estilos.cadastro import CSS
from src.paginas.cadastro import SETA, SUPABASE_CDN, campo, campo_senha, ilustracao
from src.comum.montar import documento, tag

TITULO = "Entrar · InTrack"
DESTINO = "login/login.html"
ESTILO = "cadastro"  # usa o mesmo visual do cadastro
SCRIPTS = ["supabase.js", "login.js"]


def formulario() -> str:
    return tag(
        "form",
        tag("h1", "Entrar"),
        tag("p", "Que bom te ver de novo. Entre para medir seus saltos.", classe="apoio"),
        campo("E-mail", "email", type="email", autocomplete="email", placeholder="voce@exemplo.com"),
        campo_senha(autocompletar="current-password", dica="Sua senha", minimo=None),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Entrar", SETA, classe="enviar", type="submit"),
        tag("p", 'Ainda não tem conta? <a href="../cadastro/cadastro.html">Criar conta</a>', classe="entrar"),
        id="login", novalidate=True,
    )


def gerar() -> str:
    corpo = ilustracao() + "\n" + tag("main", formulario(), classe="formulario")
    return documento(
        TITULO, corpo, origem="src/paginas/login.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + [f"../scripts/{s}" for s in SCRIPTS],
    )
