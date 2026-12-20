"""Página inicial (index.html): leva para a tela de cadastro, onde o site começa."""
from src.comum.montar import documento, tag

TITULO = "InTrack"
DESTINO = "index.html"
PRIMEIRA_TELA = "cadastro/cadastro.html"


def gerar() -> str:
    # O redirecionamento é feito pelo navegador, sem precisar de JavaScript; o link serve de reserva.
    redireciona = f'<meta http-equiv="refresh" content="0; url={PRIMEIRA_TELA}">\n'
    corpo = tag("p", f'Abrindo o InTrack… Se nada acontecer, <a href="{PRIMEIRA_TELA}">clique aqui</a>.')
    return documento(TITULO, corpo, origem="src/paginas/inicio.py", cabecalho=redireciona)
