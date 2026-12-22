"""Gera o site do InTrack a partir do código em codigos/.

Uso (na raiz do projeto):  python build.py

Tudo o que é gerado vai para site/ (é o que o GitHub Pages publica), menos o index.html da raiz, que só leva
para a primeira tela. Cada página em codigos/ diz:
  DESTINO  onde o .html é gerado (só a estrutura, sem código)
  CSS      o estilo escrito em Python, gerado em site/estilos/<ESTILO>.css
  SCRIPTS  os .js que ela usa (caminhos dentro de codigos/), copiados para site/scripts/
As imagens de imagens/ são copiadas para site/imagens/.
Depois de mudar qualquer coisa em codigos/ ou imagens/, rode este script e envie os arquivos gerados junto.
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

from codigos.conta.cadastro import pagina as cadastro  # noqa: E402
from codigos.conta.login import pagina as login  # noqa: E402
from codigos.inicio import pagina as inicio  # noqa: E402
from codigos.perfil import pagina as perfil  # noqa: E402
from codigos.testes_fisicos.corrida import pagina as corrida  # noqa: E402
from codigos.testes_fisicos.salto import pagina as salto  # noqa: E402

PAGINAS = [inicio, cadastro, login, perfil, salto, corrida]
SITE = RAIZ / "site"


def gerar(caminho: Path, texto: str) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(texto, encoding="utf-8", newline="\n")
    print(f"gerado: {caminho.relative_to(RAIZ).as_posix()}")


def copiar(origem: Path, destino: Path) -> None:
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(origem, destino)
    print(f"copiado: {destino.relative_to(RAIZ).as_posix()}")


def main() -> None:
    for pagina in PAGINAS:
        gerar(RAIZ / pagina.DESTINO, pagina.gerar())
        css = getattr(pagina, "CSS", None)
        if css:
            gerar(SITE / "estilos" / f"{pagina.ESTILO}.css", css + "\n")
        for script in getattr(pagina, "SCRIPTS", []):
            copiar(RAIZ / "codigos" / script, SITE / "scripts" / Path(script).name)
    for imagem in sorted((RAIZ / "imagens").iterdir()):
        if imagem.is_file():
            copiar(imagem, SITE / "imagens" / imagem.name)


if __name__ == "__main__":
    main()
