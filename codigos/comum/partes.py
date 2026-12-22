"""Pedaços de página usados por mais de uma tela."""

# Seta dos botões principais (fica à direita do texto e anda um pouco no hover).
SETA = (
    '<svg viewBox="0 0 26 14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
    '<path d="M0 7h24M18 1l6 6-6 6"/></svg>'
)

# Esportes que o atleta pode escolher (cadastro e Editar perfil), em ordem alfabética para achar rápido na lista.
# "Outro" fica por último: ao escolher, aparece o campo "Qual esporte?" e o que a pessoa escreve é salvo como esporte.
ESPORTES = [
    "Atletismo", "Basquete", "Beach tennis", "Boxe", "Ciclismo", "Corrida de rua", "CrossFit", "Futebol",
    "Futebol americano", "Futevôlei", "Futsal", "Ginástica", "Handebol", "Jiu-jítsu", "Judô", "Muay thai",
    "Natação", "Padel", "Skate", "Surfe", "Taekwondo", "Tênis", "Tênis de mesa", "Vôlei", "Vôlei de praia",
]
OUTRO = "Outro"
