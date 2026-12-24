"""Feed (site/feed/feed.html): as publicações, separadas em abas no alto da tela.

  Seguindo      de quem a pessoa segue
  Treinadores   dicas e treinos de treinadores e preparadores físicos
  Clubes        seletivas, peneiras e notícias de clubes e equipes
  Em alta       o que mais está sendo curtido no app
Uma aba por vez (feed.html#seguindo, #treinadores, #clubes, #em-alta), trocada pelo feed.js.

As publicações ainda são EXEMPLO, fixas aqui (pessoas e clubes inventados): ainda não há tabela de posts nem de
seguidores no Supabase. Curtir, Salvar e Seguir mudam só na tela e voltam ao recarregar.
Cada publicação pode ter uma foto ou vídeo (por enquanto, um recorte da ilustração da marca, comum/recortes.py) e o
resultado de um teste físico do InTrack.
"""
from codigos.comum.app import menu
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.feed.estilo import CSS

TITULO = "Feed · InTrack"
DESTINO = "site/feed/feed.html"
ESTILO = "feed"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/feed.css
SCRIPTS = ["comum/supabase.js", "comum/publicar.js", "feed/feed.js"]  # caminhos em codigos/, copiados para site/scripts/

# (âncora, nome da aba, frase de apoio do topo da lista)
ABAS = [
    ("seguindo", "Seguindo", "Publicações de quem você segue."),
    ("treinadores", "Treinadores", "Treinos e dicas de treinadores e preparadores físicos."),
    ("clubes", "Clubes", "Seletivas, peneiras e notícias de clubes e equipes."),
    ("em-alta", "Em alta", "O que mais está sendo curtido no InTrack hoje."),
]

# Publicações de exemplo, por aba. Campos:
#   nome, usuario, tipo ("atleta", "treinador" ou "clube"), rotulo (texto do selo, se não for o de TIPOS),
#   selo (esporte ou função), quando, texto,
#   recorte (número em comum/recortes.py) e duracao (se for vídeo), teste (nome, marca, unidade, evolução),
#   curtidas, comentarios, seguindo (se a pessoa já segue quem publicou)
POSTS = {
    "seguindo": [
        dict(nome="Bia Tavares", usuario="biatavares", tipo="atleta", selo="Vôlei", quando="2 h",
             texto="Recorde no teste de salto! Seis meses de pliometria duas vezes por semana.",
             teste=("Salto vertical", "58", "cm", "+4 cm desde outubro"), curtidas=214, comentarios=31),
        dict(nome="Lucas Prado", usuario="lucasprado", tipo="atleta", selo="Atletismo · 100 m rasos", quando="5 h",
             texto="Treino de saída de bloco. Ainda perco tempo nos primeiros 10 m: aceito dicas.",
             recorte=3, duracao="0:14", curtidas=96, comentarios=18),
        dict(nome="Rafa Nunes", usuario="rafanunes", tipo="atleta", selo="Corrida de rua", quando="1 d",
             texto="Longão de domingo: 16 km, terminando mais rápido do que comecei.",
             teste=("Ritmo na corrida", "4:31", "/km", "−9 s/km no mês"), curtidas=152, comentarios=12),
        dict(nome="Júlia Castro", usuario="ju.castro", tipo="atleta", selo="Basquete", quando="2 d",
             texto="Treino de arremesso depois da aula. 50 bolas por dia até o estadual.",
             recorte=9, curtidas=88, comentarios=7),
    ],
    "treinadores": [
        dict(nome="Carla Menezes", usuario="carla.prep", tipo="treinador", rotulo="Treinadora", selo="Preparadora física", quando="3 h",
             texto="Três exercícios para ganhar impulsão: agachamento com salto, salto na caixa e saltos laterais. "
                   "3 séries de 6, com descanso completo entre elas.",
             recorte=1, duracao="0:45", curtidas=1320, comentarios=87, seguindo=False),
        dict(nome="Diego Ramos", usuario="treinador.diego", tipo="treinador", selo="Treinador de corrida", quando="8 h",
             texto="Ritmo de prova se treina antes da prova: uma vez por semana, faça 3 blocos de 2 km no ritmo que você "
                   "quer correr no dia.",
             curtidas=640, comentarios=42, seguindo=True),
        dict(nome="Renata Lima", usuario="renata.volei", tipo="treinador", rotulo="Treinadora", selo="Técnica de vôlei", quando="1 d",
             texto="O bloqueio começa no deslocamento, não no salto. Olhe o levantador, depois a bola, depois o atacante.",
             recorte=7, duracao="0:22", curtidas=905, comentarios=56, seguindo=False),
    ],
    "clubes": [
        dict(nome="Associação Pista Alta", usuario="pistaalta", tipo="clube", selo="Atletismo", quando="4 h",
             texto="Seletiva para a equipe sub-18 no dia 15 de janeiro. Leve o resultado do seu teste de salto do InTrack.",
             recorte=6, curtidas=410, comentarios=64, seguindo=True),
        dict(nome="Vôlei Serra Verde", usuario="voleiserraverde", tipo="clube", selo="Vôlei", quando="1 d",
             texto="Peneira aberta para meninas de 13 a 17 anos. Procuramos centrais e ponteiras.",
             recorte=2, curtidas=287, comentarios=40, seguindo=False),
        dict(nome="Maré Azul Natação", usuario="mareazul", tipo="clube", selo="Natação", quando="3 d",
             texto="Parabéns à equipe pelas 12 medalhas no regional! Próxima parada: o estadual de verão.",
             curtidas=530, comentarios=29, seguindo=False),
    ],
    "em-alta": [
        dict(nome="Carla Menezes", usuario="carla.prep", tipo="treinador", rotulo="Treinadora", selo="Preparadora física", quando="3 h",
             texto="Três exercícios para ganhar impulsão: agachamento com salto, salto na caixa e saltos laterais.",
             recorte=1, duracao="0:45", curtidas=1320, comentarios=87, seguindo=False),
        dict(nome="Thiago Alves", usuario="thiagoalves", tipo="atleta", selo="Futebol", quando="6 h",
             texto="Primeira vez passando dos 60 cm. O treinador do sub-20 já pediu o vídeo.",
             teste=("Salto vertical", "61,5", "cm", "Top 5% do futebol sub-20"), recorte=8, duracao="0:09",
             curtidas=980, comentarios=112, seguindo=False),
        dict(nome="Vôlei Serra Verde", usuario="voleiserraverde", tipo="clube", selo="Vôlei", quando="1 d",
             texto="Peneira aberta para meninas de 13 a 17 anos. Procuramos centrais e ponteiras.",
             recorte=2, curtidas=287, comentarios=40, seguindo=False),
    ],
}

TIPOS = {"atleta": "", "treinador": "Treinador", "clube": "Clube"}

# Ícones das ações, com traço de 2px (o mesmo das bordas do guia).
def _icone(caminho: str) -> str:
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true">{caminho}</svg>')


CURTIR = _icone('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>')
COMENTAR = _icone('<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>')
COMPARTILHAR = _icone('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>')
SALVAR = _icone('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>')


def iniciais(nome: str) -> str:
    partes = nome.split()
    return (partes[0][0] + (partes[-1][0] if len(partes) > 1 else "")).upper()


def numero(n: int) -> str:
    """1320 -> "1,3 mil", como nas redes sociais."""
    return f"{n / 1000:.1f} mil".replace(".", ",").replace(",0 mil", " mil") if n >= 1000 else str(n)


def post(p: dict) -> str:
    tipo = p.get("rotulo", TIPOS[p["tipo"]])
    nome = tag("strong", p["nome"]) + (tag("span", tipo, classe="tipo") if tipo else "")
    seguir = ""
    if "seguindo" in p:
        seguir = tag("button", "Seguindo" if p["seguindo"] else "Seguir", type="button", classe="seguir",
                     aria_pressed="true" if p["seguindo"] else "false", aria_label=f"Seguir {p['nome']}")
    cabeca = tag(
        "header",
        tag("div", iniciais(p["nome"]), classe=f"avatar {p['tipo']}", aria_hidden="true"),
        tag("div", tag("p", nome, classe="quem"), tag("p", f"@{p['usuario']} · {p['selo']} · {p['quando']}", classe="detalhe"), classe="autor"),
        seguir,
    )
    partes = [cabeca, tag("p", p["texto"], classe="texto")]
    if "teste" in p:
        teste, marca, unidade, evolucao = p["teste"]
        partes.append(tag(
            "div",
            tag("p", f"{teste} · teste InTrack", classe="rotulo"),
            tag("p", tag("strong", marca) + tag("small", unidade), classe="marca"),
            tag("p", evolucao, classe="evolucao"),
            classe="resultado",
        ))
    if "recorte" in p:
        descricao = ("Vídeo" if p.get("duracao") else "Foto") + f" de {p['nome']}"
        partes.append(tag(
            "div",
            tag("span", p["duracao"], classe="duracao") if p.get("duracao") else "",
            classe=f"midia recorte-{p['recorte']}", role="img", aria_label=descricao,
        ))
    acoes = tag(
        "div",
        tag("button", CURTIR + tag("span", numero(p["curtidas"]), data_n=p["curtidas"]), type="button", classe="curtir", aria_pressed="false", aria_label="Curtir"),
        tag("button", COMENTAR + tag("span", numero(p["comentarios"])), type="button", aria_label="Comentários"),
        tag("button", COMPARTILHAR, type="button", aria_label="Compartilhar"),
        tag("button", SALVAR, type="button", classe="salvar", aria_pressed="false", aria_label="Salvar"),
        classe="acoes",
    )
    partes.append(acoes)
    return tag("article", *partes, classe="post")


def abas() -> str:
    links = [tag("a", nome, href=f"#{chave}", data_aba=chave) for chave, nome, _ in ABAS]
    return tag("nav", *links, classe="abas", aria_label="Tipo de publicação")


def listas() -> str:
    # id "lista-<aba>": se fosse igual ao #endereço, o navegador rolaria a página até a lista.
    return "\n".join(
        tag("section", tag("p", apoio, classe="apoio"), *[post(p) for p in POSTS[chave]],
            id=f"lista-{chave}", classe="lista", aria_label=nome, hidden=chave != ABAS[0][0])
        for chave, nome, apoio in ABAS
    )


def gerar() -> str:
    topo = tag("div", tag("h1", "Feed"), abas(), classe="topo")
    folha = tag("main", topo, listas(), classe="folha")
    return documento(
        TITULO,
        menu("feed") + "\n" + tag("div", folha, classe="app"),
        origem="codigos/feed/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
