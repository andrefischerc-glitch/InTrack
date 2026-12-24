"""Recortes da ilustração da marca, usados como fotos de exemplo enquanto não há fotos reais (perfil e feed).

Uso: classe "recorte-N" num elemento com background-image da cena; recortes() devolve as regras de CSS.
"""
from codigos.comum.estilo import regra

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
