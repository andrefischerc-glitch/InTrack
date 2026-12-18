"""Gera as páginas HTML do InTrack a partir do código Python em src/.

Uso (na raiz do projeto):  python build.py

Cada página gera um .html (só a estrutura, sem código), um estilo.css (escrito em Python) e uma cópia do JavaScript;
os arquivos gerados são os que o GitHub Pages publica.
Depois de mudar qualquer coisa em src/, rode este script e envie os arquivos gerados junto.
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

from src.cadastro import pagina as cadastro  # noqa: E402
from src.inicio import pagina as inicio  # noqa: E402
from src.login import pagina as login  # noqa: E402
from src.salto import pagina as salto  # noqa: E402

PAGINAS = [inicio, cadastro, login, salto]


def main() -> None:
    for pagina in PAGINAS:
        destino = RAIZ / pagina.DESTINO
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(pagina.gerar(), encoding="utf-8", newline="\n")
        print(f"gerado: {pagina.DESTINO}")
        css = getattr(pagina, "CSS", None)
        if css:  # estilo escrito em Python (estilo.py) vira o arquivo estilo.css
            (destino.parent / "estilo.css").write_text(css + "\n", encoding="utf-8", newline="\n")
            print(f"gerado: {destino.parent.relative_to(RAIZ).as_posix()}/estilo.css")
        scripts = list(getattr(pagina, "EXTRAS", []))
        if getattr(pagina, "SCRIPT", None):
            scripts.append(pagina.SCRIPT)
        for script in scripts:  # o JavaScript é copiado para a pasta da página
            shutil.copyfile(script, destino.parent / script.name)
            print(f"copiado: {destino.parent.relative_to(RAIZ).as_posix()}/{script.name}")


if __name__ == "__main__":
    main()
