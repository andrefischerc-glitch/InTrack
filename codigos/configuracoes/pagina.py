"""Configurações da conta (site/configuracoes/configuracoes.html), aberta pela engrenagem do perfil.

Só o que é pessoal, o que não aparece no perfil (o público é editado no lápis do perfil):
  Dados pessoais   nascimento, altura e peso (altura e peso servem para os testes físicos)
  Contato          e-mail da conta e telefone
  Testes físicos   onde ficarão os vídeos dos testes (ainda não são salvos: por enquanto, só o aviso)
  Conta            trocar a senha e sair
O funcionamento fica em configuracoes.js; os dados, na tabela perfis (colunas em supabase/schema.sql).
"""
from codigos.comum.app import menu
from codigos.comum.montar import SUPABASE_CDN, documento, publicados, tag
from codigos.comum.partes import SETA
from codigos.configuracoes.estilo import CSS

TITULO = "Configurações · InTrack"
DESTINO = "site/configuracoes/configuracoes.html"
ESTILO = "configuracoes"  # CSS escrito em estilo.py (nesta pasta), gerado em site/estilos/configuracoes.css
SCRIPTS = ["comum/supabase.js", "configuracoes/configuracoes.js"]  # caminhos em codigos/, copiados para site/scripts/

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
    return tag(
        "div",
        tag("a", VOLTAR + "Perfil", href="../perfil/perfil.html", classe="voltar"),
        tag("h1", "Configurações"),
        tag("p", "Só você vê o que está aqui. Foto, nome, bio e recordes são editados no lápis do perfil.", classe="apoio"),
        classe="topo",
    )


def dados() -> str:
    """Dados pessoais e contato: um formulário, um Salvar."""
    pessoais = tag(
        "section",
        tag("h2", "Dados pessoais"),
        campo("Data de nascimento", "nascimento", type="date", autocomplete="bday"),
        tag(
            "div",
            campo("Altura (cm)", "altura_cm", type="number", inputmode="numeric", min=100, max=250, step=1, placeholder="Ex.: 172"),
            campo("Peso (kg)", "peso_kg", type="number", inputmode="decimal", min=20, max=250, step=0.1, placeholder="Ex.: 64,5"),
            classe="duas",
        ),
        tag("p", "Altura e peso são opcionais. Servem para os testes físicos calcularem melhor as medidas.", classe="dica"),
    )
    contato = tag(
        "section",
        tag("h2", "Contato"),
        campo("E-mail", "email", "Para trocar, enviamos um link de confirmação para o e-mail novo.",
              type="email", autocomplete="email", required=True),
        campo("Telefone", "telefone", type="tel", autocomplete="tel", inputmode="tel", maxlength=20, placeholder="(41) 99999-9999"),
    )
    return tag(
        "form",
        pessoais,
        contato,
        mensagem("aviso-dados"),
        tag("button", "Salvar", SETA, type="submit", classe="principal"),
        id="form-dados", novalidate=True,
    )


def testes() -> str:
    return tag(
        "section",
        tag("h2", "Testes físicos"),
        tag(
            "div",
            tag("p", tag("strong", "Nenhum vídeo salvo ainda.")),
            tag("p", "Os vídeos dos seus testes de salto e de corrida vão ficar guardados aqui, com a data e o resultado de cada um."),
            tag("p", '<a href="../testes-fisicos/salto.html">Fazer um teste</a>'),
            classe="vazio", id="lista-testes",
        ),
        classe="testes",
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
    return tag(
        "section",
        tag("h2", "Conta"),
        senha,
        tag("div", tag("button", "Sair da conta", type="button", id="sair", classe="texto"), classe="sair-linha"),
        classe="conta",
    )


def gerar() -> str:
    folha = tag("main", topo(), dados(), testes(), conta(), classe="folha", aria_busy="true")
    return documento(
        TITULO,
        menu("perfil") + "\n" + tag("div", folha, classe="app"),
        origem="codigos/configuracoes/pagina.py",
        estilos=[f"../estilos/{ESTILO}.css"],
        scripts=[SUPABASE_CDN] + publicados(SCRIPTS),
    )
