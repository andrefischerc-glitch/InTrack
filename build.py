"""Gera as páginas HTML do InTrack a partir do código Python em src/.

Uso (na raiz do projeto):  python build.py

Cada página gera um .html (só a estrutura, sem código); os estilos (src/estilos/, escritos em Python) viram .css
(salto e corrida guardam o seu dentro da própria pasta, as outras telas em estilos/) e o JavaScript é copiado
para a pasta da página (salto, corrida) ou para scripts/ (compartilhado);
os arquivos gerados são os que o GitHub Pages publica.
Depois de mudar qualquer coisa em src/, rode este script e envie os arquivos gerados junto.
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ))

from src.paginas import cadastro, inicio, login, perfil  # noqa: E402
from src.testes_fisicos.corrida import pagina as corrida  # noqa: E402
from src.testes_fisicos.salto import pagina as salto  # noqa: E402

PAGINAS = [inicio, cadastro, login, perfil, salto, corrida]


def main() -> None:
    for pagina in PAGINAS:
        destino = RAIZ / pagina.DESTINO
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(pagina.gerar(), encoding="utf-8", newline="\n")
        print(f"gerado: {pagina.DESTINO}")
        css = getattr(pagina, "CSS", None)
        if css:  # estilo escrito em Python (src/estilos/) vira estilos/<nome>.css
            # Teste físico (salto, corrida): o CSS fica na pasta da própria página. As demais usam estilos/.
            arquivo = destino.parent / "estilo.css" if getattr(pagina, "ESTILO_PROPRIO", False) else RAIZ / "estilos" / f"{pagina.ESTILO}.css"
            arquivo.parent.mkdir(exist_ok=True)
            arquivo.write_text(css + "\n", encoding="utf-8", newline="\n")
            print(f"gerado: {arquivo.relative_to(RAIZ).as_posix()}")
        for nome in getattr(pagina, "SCRIPTS", []):  # JavaScript compartilhado: de src/scripts/ para scripts/
            (RAIZ / "scripts").mkdir(exist_ok=True)
            shutil.copyfile(RAIZ / "src" / "scripts" / nome, RAIZ / "scripts" / nome)
            print(f"copiado: scripts/{nome}")
        for nome in getattr(pagina, "SCRIPTS_PROPRIOS", []):  # JavaScript da página: da pasta dela para a pasta gerada dela
            shutil.copyfile(Path(pagina.__file__).parent / nome, destino.parent / nome)
            print(f"copiado: {destino.parent.relative_to(RAIZ).as_posix()}/{nome}")

if __name__ == "__main__":
    main()
