"""Tela de login (login/index.html). Usa o mesmo visual do cadastro."""
from pathlib import Path

from src.cadastro.estilo import CSS
from src.cadastro.pagina import SETA, campo, campo_senha, ilustracao
from src.comum.montar import documento, tag

PASTA = Path(__file__).parent
TITULO = "Entrar · InTrack"
DESTINO = "login/index.html"
SCRIPT = PASTA / "script.js"
EXTRAS = [PASTA.parent / "comum" / "supabase.js"]


def formulario() -> str:
    return tag(
        "form",
        tag("h1", "Entrar"),
        tag("p", "Que bom te ver de novo. Entre para medir seus saltos.", classe="apoio"),
        campo("E-mail", "email", type="email", autocomplete="email", placeholder="voce@exemplo.com"),
        campo_senha(autocompletar="current-password", dica="Sua senha", minimo=None),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Entrar", SETA, classe="enviar", type="submit"),
        tag("p", 'Ainda não tem conta? <a href="../cadastro/index.html">Criar conta</a>', classe="entrar"),
        id="login", novalidate=True,
    )


def gerar() -> str:
    corpo = ilustracao() + "\n" + tag("main", formulario(), classe="formulario")
    return documento(
        TITULO, corpo, origem="src/login/pagina.py",
        estilos=["estilo.css"],
        scripts=["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2", "supabase.js", "script.js"],
    )
