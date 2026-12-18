"""Gera as páginas HTML do InTrack a partir do código Python em src/.

Uso (na raiz do projeto):  python build.py

Cada página gera um .html (só a estrutura, sem código); os estilos (src/estilos/, escritos em Python) viram estilos/*.css
e o JavaScript de src/scripts/ é copiado para scripts/;
os arquivos gerados são os que o GitHub Pages publica.
Depois de mudar qualquer coisa em src/, rode este script e envie os arquivos gerados junto.
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

from src.paginas import cadastro, inicio, login, salto  # noqa: E402

PAGINAS = [inicio, cadastro, login, salto]


def main() -> None:
    for pagina in PAGINAS:
        destino = RAIZ / pagina.DESTINO
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(pagina.gerar(), encoding="utf-8", newline="\n")
        print(f"gerado: {pagina.DESTINO}")
        css = getattr(pagina, "CSS", None)
        if css:  # estilo escrito em Python (src/estilos/) vira estilos/<nome>.css
            arquivo = RAIZ / "estilos" / f"{pagina.ESTILO}.css"
            arquivo.parent.mkdir(exist_ok=True)
            arquivo.write_text(css + "\n", encoding="utf-8", newline="\n")
            print(f"gerado: estilos/{arquivo.name}")
        for nome in getattr(pagina, "SCRIPTS", []):  # JavaScript de src/scripts/ vai para scripts/
            (RAIZ / "scripts").mkdir(exist_ok=True)
            shutil.copyfile(RAIZ / "src" / "scripts" / nome, RAIZ / "scripts" / nome)
            print(f"copiado: scripts/{nome}")

if __name__ == "__main__":
    main()
