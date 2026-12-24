"""Configurações da conta (site/configuracoes/configuracoes.html), aberta pelo menu da engrenagem do perfil.

Só o que é pessoal, o que não aparece no perfil (o público é editado no lápis do perfil). Uma seção por vez, escolhida
nas abas ou no menu da engrenagem (configuracoes.html#dados, #contato, #testes, #conta; lista em comum/app.py):
  Dados pessoais   nascimento, altura e peso (altura e peso servem para os testes físicos)
  Contato          e-mail da conta e telefone
  Testes físicos   os vídeos dos testes: quem vê cada um (público ou privado) e quais ficam em destaque no perfil
  Conta            trocar a senha e sair
O funcionamento fica em configuracoes.js; os dados, nas tabelas perfis e testes (supabase/schema.sql).
"""
from codigos.comum.app import CONFIGURACOES, menu
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.comum.partes import SETA
from codigos.configuracoes.estilo import CSS

TITULO = "Configurações · InTrack"
DESTINO = "site/configuracoes/configuracoes.html"
ESTILO = "configuracoes"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/configuracoes.css
SCRIPTS = ["comum/supabase.js", "comum/publicar.js", "configuracoes/configuracoes.js"]  # caminhos em codigos/, copiados para site/scripts/

VOLTAR = (
    '<svg viewBox="0 0 26 14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
    '<path d="M26 7H2M8 1L2 7l6 6"/></svg>'
)


def campo(rotulo: str, id: str, dica: str = "", **atributos) -> str:
    """Rótulo + campo com o mesmo id e name, e uma dica opcional embaixo."""
    partes = [tag("label", rotulo, para=id), tag("input", id=id, name=id, **atributos)]
    if dica:
        partes.append(tag("p", dica, classe="dica"))
    return tag("div", *partes, classe="campo")


def mensagem(id: str) -> str:
    """Linha de aviso de um formulário (erro em vermelho, sucesso em verde)."""
    return tag("p", "", id=id, classe="aviso", role="status", aria_live="polite", hidden=True)


def topo() -> str:
    abas = tag(
        "nav",
        *[tag("a", nome, href=f"#{chave}", data_secao=chave) for chave, nome, _ in CONFIGURACOES],
        classe="abas", aria_label="Seções das configurações",
    )
    return tag(
        "div",
        tag("a", VOLTAR + "Perfil", href="../perfil/perfil.html", classe="voltar"),
        tag("h1", "Configurações"),
        tag("p", "Só você vê o que está aqui. Foto, nome, bio e recordes são editados no lápis do perfil.", classe="apoio"),
        abas,
        classe="topo",
    )


def secao(chave: str, *conteudo: str) -> str:
    """Uma seção das configurações, com o título da lista em comum/app.py. configuracoes.js mostra uma por vez."""
    nome = next(n for c, n, _ in CONFIGURACOES if c == chave)
    # id "secao-<chave>", não só "<chave>": com o mesmo nome do #endereço, o navegador rolaria a página até a seção.
    return tag("section", tag("h2", nome), *conteudo, id=f"secao-{chave}", classe="secao")


def salvar(id_aviso: str) -> str:
    return mensagem(id_aviso) + tag("button", "Salvar", SETA, type="submit", classe="principal")


def dados() -> str:
    form = tag(
        "form",
        campo("Data de nascimento", "nascimento", type="date", autocomplete="bday"),
        tag(
            "div",
            campo("Altura (cm)", "altura_cm", type="number", inputmode="numeric", min=100, max=250, step=1, placeholder="Ex.: 172"),
            campo("Peso (kg)", "peso_kg", type="number", inputmode="decimal", min=20, max=250, step=0.1, placeholder="Ex.: 64,5"),
            classe="duas",
        ),
        tag("p", "Altura e peso são opcionais. Servem para os testes físicos calcularem melhor as medidas.", classe="dica"),
        salvar("aviso-dados"),
        id="form-dados", novalidate=True,
    )
    return secao("dados", form)


def contato() -> str:
    form = tag(
        "form",
        campo("E-mail", "email", "Para trocar, enviamos um link de confirmação para o e-mail novo.",
              type="email", autocomplete="email", required=True),
        campo("Telefone", "telefone", type="tel", autocomplete="tel", inputmode="tel", maxlength=20, placeholder="(41) 99999-9999"),
        salvar("aviso-contato"),
        id="form-contato", novalidate=True,
    )
    return secao("contato", form)


def testes() -> str:
    """Lista dos vídeos (montada pelo configuracoes.js): cada um com Público/Privado, Destaque e Apagar."""
    return secao(
        "testes",
        tag(
            "p",
            "Cada vídeo começa <strong>privado</strong>: só você vê. Os <strong>públicos</strong> aparecem para quem visitar o seu perfil, "
            "e até 3 deles podem ficar em <strong>destaque</strong>, no alto do perfil.",
            classe="apoio",
        ),
        tag("p", "", id="contagem-destaques", classe="contagem", hidden=True),
        mensagem("aviso-testes"),
        tag("div", "", id="lista-testes", classe="lista-testes"),
        tag(
            "div",
            tag("p", tag("strong", "Nenhum vídeo salvo ainda.")),
            tag("p", "Os vídeos dos seus testes de salto e de corrida ficam guardados aqui, com a data e o resultado de cada um."),
            tag("p", '<a href="../testes-fisicos/salto.html">Fazer um teste</a>'),
            classe="vazio", id="testes-vazio", hidden=True,
        ),
    )


def conta() -> str:
    senha = tag(
        "form",
        tag("h3", "Trocar senha"),
        tag(
            "div",
            campo("Senha nova", "senha", type="password", autocomplete="new-password", minlength=8, required=True, placeholder="Mínimo de 8 caracteres"),
            campo("Repita a senha", "senha2", type="password", autocomplete="new-password", minlength=8, required=True),
            classe="duas",
        ),
        mensagem("aviso-senha"),
        tag("button", "Trocar senha", type="submit", classe="secundario"),
        id="form-senha", novalidate=True,
    )
    return secao(
        "conta",
        senha,
        tag("div", tag("button", "Sair da conta", type="button", id="sair", classe="texto"), classe="sair-linha"),
    )


def gerar() -> str:
    folha = tag("main", topo(), dados(), contato(), testes(), conta(), classe="folha", aria_busy="true")
    return documento(
        TITULO,
        menu("perfil") + "\n" + tag("div", folha, classe="app"),
        origem="codigos/configuracoes/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
