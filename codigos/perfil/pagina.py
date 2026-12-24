"""Página de perfil do atleta (site/perfil/perfil.html).

Funciona com o Supabase (perfil.js): foto, banner, nome, @usuario, esporte, modalidade, cidade, bio e os recordes vêm
da tabela perfis e são editados na janela do lápis. As publicações vêm da tabela posts (posts.js): por enquanto cada
pessoa vê só as próprias. Ao tocar numa, abre a janela com a foto ou vídeo, a legenda e os comentários.
Seguidores e seguindo ainda são EXEMPLO, fixos aqui.

Segue o esquema do cadastro, numa coluna só no meio da tela (como um feed):
  menu              Feed, Testes, Perfil e Publicar (comum/app.py, igual nos testes); no celular, no rodapé.
  pista             o banner, da largura da coluna (sem banner, a ilustração da marca), e a engrenagem, que abre o
                    menu das configurações (Dados pessoais, Contato, Testes físicos, Conta).
  folha (papel)     foto de perfil e lápis (editar), @usuario com o nome embaixo (pequeno), números, recordes dos
                    testes, os vídeos em destaque (escolhidos em Configurações > Testes físicos) e as publicações. No celular ela sobe sobre o banner, com os cantos de cima arredondados.
"""
from codigos.perfil.estilo import CSS
from codigos.comum.app import CONFIGURACOES, menu
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.comum.partes import ESPORTES, OUTRO, SETA

TITULO = "Perfil · InTrack"
DESTINO = "site/perfil/perfil.html"
ESTILO = "perfil"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/perfil.css
SCRIPTS = ["comum/supabase.js", "comum/publicar.js", "perfil/perfil.js", "perfil/posts.js"]  # caminhos em codigos/, copiados para site/scripts/

# Seguidores e seguindo ainda são exemplo (não há tabela de seguidores). As publicações são contadas pelo posts.js.
ATLETA = {
    "publicacoes": "0",
    "seguidores": "1.204",
    "seguindo": "312",
}

# Recordes: (chave usada nos ids e no perfil.js, nome do teste, unidade). Os valores vêm da tabela perfis.
RECORDES = [
    ("salto", "Salto vertical", "cm"),
    ("corrida", "Ritmo na corrida", "/km"),
]

# Exemplo do campo Modalidade para cada esporte (o perfil.js troca o exemplo quando o esporte muda).
# Sem esporte escolhido, ou com um esporte fora desta lista, vale MODALIDADE_PADRAO.
MODALIDADES = {
    "Atletismo": "Ex.: 100 m rasos",
    "Basquete": "Ex.: 3x3",
    "Beach tennis": "Ex.: Duplas",
    "Boxe": "Ex.: Peso-leve",
    "Ciclismo": "Ex.: Mountain bike",
    "Corrida de rua": "Ex.: Meia maratona",
    "CrossFit": "Ex.: RX",
    "Futebol": "Ex.: Society",
    "Futebol americano": "Ex.: Flag football",
    "Futevôlei": "Ex.: Duplas",
    "Futsal": "Ex.: Sub-20",
    "Ginástica": "Ex.: Artística",
    "Handebol": "Ex.: Handebol de praia",
    "Jiu-jítsu": "Ex.: No-gi",
    "Judô": "Ex.: Meio-leve (-73 kg)",
    "Muay thai": "Ex.: Amador",
    "Natação": "Ex.: 50 m livre",
    "Padel": "Ex.: Duplas",
    "Skate": "Ex.: Street",
    "Surfe": "Ex.: Shortboard",
    "Taekwondo": "Ex.: Kyorugui (luta)",
    "Tênis": "Ex.: Simples",
    "Tênis de mesa": "Ex.: Simples",
    "Vôlei": "Ex.: Quadra 6v6",
    "Vôlei de praia": "Ex.: Duplas",
    OUTRO: "Ex.: Categoria ou prova",
}
MODALIDADE_PADRAO = "Ex.: 100 m rasos"

# Lápis do botão de editar (desenhado com 2px, como as bordas do guia).
LAPIS = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/></svg>'
)

# Engrenagem do canto de cima (abre as configurações pessoais).
ENGRENAGEM = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>'
    '<circle cx="12" cy="12" r="3"/></svg>'
)

def pista() -> str:
    """Banner (ou a ilustração, enquanto não há banner) e a engrenagem das configurações.
    Fica escondido (aria-busy) até perfil.js preencher com os dados da pessoa."""
    foto = tag("img", id="banner", classe="arte", src="../imagens/cena.png", alt="")
    return tag("aside", foto, configuracoes(), classe="pista", aria_busy="true")


def configuracoes() -> str:
    """Engrenagem do canto de cima: abre um menu (como um hambúrguer) com as seções das configurações.
    Cada item leva a configuracoes.html já na seção escolhida. Abrir e fechar fica no perfil.js."""
    botao = tag(
        "button", ENGRENAGEM, type="button", id="abrir-config", classe="icone engrenagem",
        aria_label="Configurações", title="Configurações", aria_expanded="false", aria_controls="menu-config",
    )
    itens = [
        tag("a", tag("strong", nome) + tag("small", apoio), href=f"../configuracoes/configuracoes.html#{chave}")
        for chave, nome, apoio in CONFIGURACOES
    ]
    lista = tag("nav", tag("p", "Configurações", classe="menu-config-titulo"), *itens,
                id="menu-config", classe="menu-config", aria_label="Configurações", hidden=True)
    return tag("div", botao, lista, classe="config")


def apresentacao() -> str:
    a = ATLETA
    # Cada número fica grudado no seu rótulo, para não quebrar a linha entre eles.
    numeros = tag(
        "p",
        *[tag("span", tag("b", a[chave], id=f"n-{chave}") + " " + rotulo) for chave, rotulo in
          [("publicacoes", "publicações"), ("seguidores", "seguidores"), ("seguindo", "seguindo")]],
        classe="numeros",
    )
    topo = tag(
        "div",
        tag("div", tag("img", id="avatar", alt="", hidden=True), tag("span", "", id="avatar-iniciais", aria_hidden="true"), classe="avatar"),
        tag("button", LAPIS, type="button", id="abrir-editar", classe="icone", aria_label="Editar perfil", title="Editar perfil", aria_haspopup="dialog"),
        classe="topo-perfil",
    )
    return tag(
        "header",
        topo,
        tag("p", tag("span", "@") + tag("span", "", id="arroba-usuario"), classe="arroba"),
        tag("h1", "", id="nome-atleta", classe="nome"),
        tag("p", "", id="meta", classe="meta"),
        tag("p", "", id="bio", classe="bio"),
        numeros,
        tag("p", 'Quer mostrar para o treinador? <a href="#">Copiar link do perfil</a>', classe="apoio"),
        classe="apresentacao", aria_busy="true",
    )


def campo(rotulo: str, id: str, controle: str = "", **atributos) -> str:
    """Rótulo + campo. Sem 'controle', monta um input de texto com o mesmo id e name."""
    controle = controle or tag("input", id=id, name=id, **atributos)
    return tag("div", tag("label", rotulo, para=id), controle, classe="campo")


def editar() -> str:
    """Janela do "Editar perfil": foto e banner no topo (como na página), os dados, os recordes. Um só botão principal: Salvar."""
    foto = tag(
        "div",
        tag("p", "Foto de perfil", classe="rotulo"),
        tag(
            "div",
            tag("div", tag("img", id="foto-previa", alt="", hidden=True), tag("span", "", id="foto-iniciais", aria_hidden="true"), classe="avatar"),
            tag(
                "div",
                tag("button", "Trocar foto", type="button", id="foto-trocar", classe="secundario"),
                tag("button", "Remover", type="button", id="foto-remover", classe="texto", hidden=True),
                classe="banner-acoes",
            ),
            classe="foto-linha",
        ),
        tag("input", type="file", id="foto-arquivo", accept="image/jpeg,image/png,image/webp", hidden=True),
        classe="banner-campo",
    )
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
    esportes = tag(
        "select",
        tag("option", "Escolha", value=""),
        *[tag("option", e, data_exemplo=MODALIDADES.get(e)) for e in ESPORTES + [OUTRO]],
        id="esporte", name="esporte",
    )
    bio = tag("textarea", "", id="bio-campo", name="bio", rows=3, maxlength=160, aria_describedby="bio-contador")
    form = tag(
        "form",
        tag(
            "div",
            tag("h2", "Editar perfil", id="editar-titulo", tabindex="-1", autofocus=True),  # foco no título ao abrir, não no "Cancelar"
            tag("button", "Cancelar", type="button", id="fechar", classe="texto"),
            classe="editar-topo",
        ),
        foto,
        banner,
        campo("Nome", "nome", autocomplete="name", required=True, maxlength=60),
        campo("Nome de usuário", "usuario", usuario),
        tag("div", campo("Esporte", "esporte", esportes), campo("Modalidade", "modalidade", maxlength=40, placeholder=MODALIDADE_PADRAO, data_padrao=MODALIDADE_PADRAO), classe="duas"),
        tag(
            "div",
            tag("label", "Qual esporte?", para="esporte_outro"),
            tag("input", id="esporte_outro", name="esporte_outro", maxlength=40, placeholder="Ex.: Remo", required=True, disabled=True),
            classe="campo", id="campo-outro", hidden=True,  # só com "Outro" escolhido; perfil.js mostra e esconde
        ),
        campo("Cidade", "cidade", autocomplete="address-level2", maxlength=60, placeholder="Ex.: Curitiba, PR"),
        tag(
            "div",
            tag("label", "Bio", para="bio-campo"),
            bio,
            tag("p", "0/160", id="bio-contador", classe="dica contador", aria_live="polite"),
            classe="campo",
        ),
        tag(
            "fieldset",
            tag("legend", "Recordes"),
            tag("p", "Deixe em branco o teste que você ainda não fez. Sem data, fica a de hoje.", classe="dica"),
            tag(
                "div",
                campo("Salto vertical (cm)", "salto_cm", type="number", inputmode="decimal", min=1, max=150, step=0.5, placeholder="Ex.: 54"),
                campo("Data", "salto_data", type="date"),
                classe="duas",
            ),
            tag(
                "div",
                campo("Ritmo (min/km)", "corrida_ritmo", inputmode="numeric", pattern=r"\d{1,2}:[0-5]\d", maxlength=5,
                      placeholder="Ex.: 4:52", title="Minutos e segundos por km, como 4:52"),
                campo("Data", "corrida_data", type="date"),
                classe="duas",
            ),
            classe="recordes-campos",
        ),
        tag("p", "", id="aviso", classe="aviso", role="alert", hidden=True),
        tag("button", "Salvar", SETA, type="submit", classe="principal"),
        id="form-perfil",
    )
    return tag("dialog", form, id="editar", classe="editar", aria_labelledby="editar-titulo")


def recordes() -> str:
    # Sem recorde, a marca fica "—" e a unidade some (perfil.js preenche).
    linhas = [
        tag(
            "tr",
            tag("th", teste, scope="row"),
            tag("td", tag("strong", "—", id=f"recorde-{chave}"), tag("small", unidade, id=f"unidade-{chave}", hidden=True)),
            tag("td", "—", id=f"data-{chave}", classe="data"),
        )
        for chave, teste, unidade in RECORDES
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


def destaques() -> str:
    """Até 3 vídeos de testes que a pessoa marcou como destaque (tabela testes). Some quando não há nenhum."""
    return tag(
        "section",
        tag("h2", "Destaques", id="destaques"),
        tag("div", "", id="lista-destaques", classe="destaques-grade"),
        classe="destaques", aria_labelledby="destaques", hidden=True,
    )


def publicacoes() -> str:
    """Grade das publicações da pessoa (montada pelo posts.js), com as abas Publicações (todas) e Vídeos."""
    abas = tag(
        "div",
        tag("button", "Publicações", type="button", role="tab", aria_selected="true", data_filtro="todas"),
        tag("button", "Vídeos", type="button", role="tab", aria_selected="false", data_filtro="videos"),
        classe="abas", role="tablist", aria_label="Publicações do atleta",
    )
    vazio = tag(
        "div",
        tag("p", tag("strong", "Nenhuma publicação ainda."), id="posts-vazio-titulo"),
        tag("p", "Use o botão Publicar para postar uma foto, um vídeo ou só um texto.", id="posts-vazio-texto"),
        tag("button", "Publicar agora", type="button", id="publicar-primeira", classe="secundario"),
        id="posts-vazio", classe="posts-vazio", hidden=True,
    )
    return tag(
        "section",
        abas,
        tag("div", "", id="grade-posts", classe="grade", role="tabpanel", aria_busy="true"),
        vazio,
        id="publicacoes", classe="publicacoes",
    )


def ver_post() -> str:
    """Janela de uma publicação: a foto ou vídeo, a legenda, os comentários e o campo de comentar (posts.js preenche)."""
    fechar = tag("button", "×", type="button", id="vp-fechar", classe="vp-fechar", aria_label="Fechar")
    autor = tag(
        "div",
        tag("div", tag("img", id="vp-avatar", alt="", hidden=True), tag("span", "", id="vp-iniciais", aria_hidden="true"), classe="avatar vp-avatar"),
        tag("p", tag("strong", "", id="vp-usuario"), tag("span", "", id="vp-data"), classe="vp-quem"),
        classe="vp-autor",
    )
    comentar = tag(
        "form",
        tag("label", "Escreva um comentário", para="comentario", classe="so-leitor"),
        tag("input", id="comentario", name="comentario", maxlength=500, autocomplete="off", placeholder="Escreva um comentário…", required=True),
        tag("button", "Enviar", type="submit", classe="vp-enviar"),
        id="form-comentar", novalidate=True,
    )
    lado = tag(
        "div",
        tag("div", autor, fechar, classe="vp-topo"),
        tag("p", "", id="vp-texto", classe="vp-texto"),
        tag("h3", "Comentários ", tag("span", "", id="vp-n-comentarios"), id="vp-titulo", tabindex="-1"),  # recebe o foco ao abrir
        tag("ol", "", id="vp-comentarios", classe="vp-comentarios"),
        tag("p", "Ainda sem comentários. Seja a primeira pessoa a comentar.", id="vp-sem-comentarios", classe="dica", hidden=True),
        tag("p", "", id="vp-aviso", classe="aviso", role="alert", hidden=True),
        comentar,
        tag("button", "Apagar publicação", type="button", id="vp-apagar", classe="texto perigo"),
        classe="vp-lado",
    )
    return tag("dialog", tag("div", "", id="vp-midia", classe="vp-midia"), lado,
               id="ver-post", classe="ver-post", aria_labelledby="vp-titulo")


def gerar() -> str:
    folha = tag("main", apresentacao(), recordes(), destaques(), publicacoes(), classe="folha")
    return documento(
        TITULO,
        menu("perfil") + "\n" + tag("div", pista(), folha, classe="app") + "\n" + editar() + "\n" + ver_post(),
        origem="codigos/perfil/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
