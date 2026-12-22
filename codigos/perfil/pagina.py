"""Página de perfil do atleta (site/perfil/perfil.html).

Funciona com o Supabase (perfil.js): nome, @usuario, esporte, posição, cidade, bio e banner vêm da tabela perfis e
são editados no "Editar perfil". Números, recordes e publicações ainda são EXEMPLO, fixos aqui.

Segue o esquema do cadastro:
  pista (vermelha)  a foto do atleta ocupa o lugar da ilustração e o nome fica onde está o slogan.
                    Sem foto, aparece a ilustração da marca.
  folha (papel)     quem é, números, o botão principal (Editar perfil), recordes dos testes e as publicações.
No celular a pista vai para cima e a folha sobe sobre ela; o menu vira uma barra no rodapé, ao alcance do polegar.
"""
from codigos.perfil.estilo import CSS
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.conta.cadastro.pagina import ESPORTES

TITULO = "Perfil · InTrack"
DESTINO = "site/perfil/perfil.html"
ESTILO = "perfil"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/perfil.css
SCRIPTS = ["comum/supabase.js", "perfil/perfil.js"]  # caminhos em codigos/, copiados para site/scripts/

# Números de exemplo. Depois virão das tabelas de posts e seguidores no Supabase.
ATLETA = {
    "publicacoes": "48",
    "seguidores": "1.204",
    "seguindo": "312",
}

# Recordes (vêm dos testes físicos): teste, marca, unidade, data, as duas marcas seguintes.
RECORDES = [
    ("Salto vertical", "54", "cm", "12 dez", ("52", "51")),
    ("Ritmo na corrida", "4:52", "/km", "8 dez", ("5:03", "5:10")),
]

# Publicações de exemplo. Sem fotos reais, cada quadro mostra um recorte da ilustração da marca.
# (descrição para leitores de tela, recorte definido no CSS, duração se for vídeo)
PUBLICACOES = [
    ("Salto de 54 cm, novo recorde", 1, "0:12"),
    ("Treino de bloqueio", 2, None),
    ("Final do estadual", 3, None),
    ("Pliometria, semana 6", 4, "0:31"),
    ("Corrida leve de 6 km", 5, None),
    ("Dia de jogo", 6, None),
    ("Saque viagem em câmera lenta", 7, "0:08"),
    ("Pré-temporada", 8, None),
    ("Primeira vez nos 50 cm", 9, "0:15"),
]

SETA = (
    '<svg viewBox="0 0 26 14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
    '<path d="M0 7h24M18 1l6 6-6 6"/></svg>'
)


def pista() -> str:
    """Banner (ou a ilustração, enquanto não há banner) e o nome no lugar do slogan: primeiro nome em branco, sobrenome em tinta.
    Fica escondido (aria-busy) até perfil.js preencher com os dados da pessoa."""
    foto = tag("img", id="banner", classe="arte", src="../imagens/cena.png", alt="")
    nome = tag("h1", tag("span", "", id="nome-primeiro"), " ", tag("span", "", id="nome-fecho", classe="fecho"), id="nome-atleta", classe="nome")
    return tag("aside", foto, nome, classe="pista", aria_busy="true")


def menu() -> str:
    itens = [("Feed", "#", False), ("Testes", "../testes-fisicos/salto.html", False), ("Perfil", "perfil.html", True)]
    links = [tag("a", texto, href=href, aria_current="page" if atual else None) for texto, href, atual in itens]
    return tag("nav", *links, classe="menu", aria_label="Principal")


def apresentacao() -> str:
    a = ATLETA
    # Cada número fica grudado no seu rótulo, para não quebrar a linha entre eles.
    numeros = tag(
        "p",
        *[tag("span", tag("b", a[chave]) + " " + rotulo) for chave, rotulo in
          [("publicacoes", "publicações"), ("seguidores", "seguidores"), ("seguindo", "seguindo")]],
        classe="numeros",
    )
    return tag(
        "header",
        tag("p", tag("span", "@") + tag("span", "", id="arroba-usuario"), classe="arroba"),
        tag("p", "", id="meta", classe="meta"),
        tag("p", "", id="bio", classe="bio"),
        numeros,
        tag("button", "Editar perfil", SETA, type="button", id="abrir-editar", classe="principal", aria_haspopup="dialog"),
        tag("p", 'Quer mostrar para o treinador? <a href="#">Copiar link do perfil</a>', classe="apoio"),
        classe="apresentacao", aria_busy="true",
    )


def campo(rotulo: str, id: str, controle: str = "", **atributos) -> str:
    """Rótulo + campo. Sem 'controle', monta um input de texto com o mesmo id e name."""
    controle = controle or tag("input", id=id, name=id, **atributos)
    return tag("div", tag("label", rotulo, para=id), controle, classe="campo")


def editar() -> str:
    """Janela do "Editar perfil": banner no topo (como na página) e os dados abaixo. Um só botão principal: Salvar."""
    banner = tag(
        "div",
        tag("p", "Banner", classe="rotulo"),
        tag("img", id="banner-previa", classe="banner-previa", src="../imagens/cena.png", alt=""),
        tag(
            "div",
            tag("button", "Trocar banner", type="button", id="banner-trocar", classe="secundario"),
            tag("button", "Remover", type="button", id="banner-remover", classe="texto", hidden=True),
            classe="banner-acoes",
        ),
        tag("input", type="file", id="banner-arquivo", accept="image/jpeg,image/png,image/webp", hidden=True),
        tag("p", "Imagem deitada, de preferência 1500 × 750 px. Ela é cortada pelo centro para caber.", classe="dica"),
        classe="banner-campo",
    )
    usuario = tag(
        "div",
        tag("span", "@"),
        tag("input", id="usuario", name="usuario", autocomplete="username", required=True, maxlength=20, spellcheck="false", autocapitalize="none"),
        classe="usuario",
    )
    esportes = tag("select", tag("option", "Escolha", value=""), *[tag("option", e) for e in ESPORTES], id="esporte", name="esporte")
    bio = tag("textarea", "", id="bio-campo", name="bio", rows=3, maxlength=160, aria_describedby="bio-contador")
    form = tag(
        "form",
        tag(
            "div",
            tag("h2", "Editar perfil", id="editar-titulo", tabindex="-1", autofocus=True),  # foco no título ao abrir, não no "Cancelar"
            tag("button", "Cancelar", type="button", id="fechar", classe="texto"),
            classe="editar-topo",
        ),
        banner,
        campo("Nome", "nome", autocomplete="name", required=True, maxlength=60),
        campo("Nome de usuário", "usuario", usuario),
        tag("div", campo("Esporte", "esporte", esportes), campo("Posição", "posicao", maxlength=40, placeholder="Ex.: Ponteira"), classe="duas"),
        campo("Cidade", "cidade", autocomplete="address-level2", maxlength=60, placeholder="Ex.: Curitiba, PR"),
        tag(
            "div",
            tag("label", "Bio", para="bio-campo"),
            bio,
            tag("p", "0/160", id="bio-contador", classe="dica contador", aria_live="polite"),
            classe="campo",
        ),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Salvar", SETA, type="submit", classe="principal"),
        id="form-perfil",
    )
    return tag("dialog", form, id="editar", classe="editar", aria_labelledby="editar-titulo")


def recordes() -> str:
    linhas = [
        tag(
            "tr",
            tag("th", teste, scope="row"),
            tag("td", tag("strong", marca), tag("small", unidade), tag("span", f"2º {seguintes[0]} · 3º {seguintes[1]}", classe="seguintes")),
            tag("td", data, classe="data"),
        )
        for teste, marca, unidade, data, seguintes in RECORDES
    ]
    tabela = tag(
        "table",
        tag("thead", tag("tr", tag("th", "Teste", scope="col"), tag("th", "Recorde", scope="col"), tag("th", "Data", scope="col"))),
        tag("tbody", *linhas),
    )
    return tag(
        "section",
        tag("h2", "Recordes", id="recordes"),
        tabela,
        tag("p", '<a href="../testes-fisicos/salto.html">Fazer um teste</a>', classe="apoio"),
        classe="recordes", aria_labelledby="recordes",
    )


def publicacoes() -> str:
    abas = tag(
        "div",
        tag("button", "Publicações", type="button", role="tab", aria_selected="true"),
        tag("button", "Vídeos", type="button", role="tab", aria_selected="false"),
        classe="abas", role="tablist", aria_label="Publicações do atleta",
    )
    quadros = [
        tag(
            "a",
            tag("span", duracao, classe="duracao") if duracao else "",
            href="#", classe=f"quadro recorte-{recorte}", aria_label=("Vídeo: " if duracao else "Foto: ") + texto,
        )
        for texto, recorte, duracao in PUBLICACOES
    ]
    return tag("section", abas, tag("div", *quadros, classe="grade", role="tabpanel"), classe="publicacoes")


def gerar() -> str:
    folha = tag("main", menu(), tag("div", apresentacao(), recordes(), publicacoes(), classe="coluna"), classe="folha")
    return documento(
        TITULO,
        pista() + "\n" + folha + "\n" + editar(),
        origem="codigos/perfil/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
