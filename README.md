# InTrack

Rede social para atletas, no estilo do Instagram: o atleta publica fotos e vídeos, segue outros atletas e acompanha a própria evolução com medições feitas por visão computacional.

> Projeto em desenvolvimento. Hoje existem cadastro e login, o medidor de salto vertical e a análise de corrida.

## Demonstração

https://andrefischerc-glitch.github.io/InTrack/

O site abre no cadastro. Por enquanto, **Criar conta** leva direto à tela de salto: abra a câmera (ou envie um vídeo pronto) e grave um salto. O site mostra a altura, o tempo de voo, o melhor salto e o histórico de tentativas.

## Como o projeto é organizado

As páginas são escritas em **Python** (pasta `src/`). O `build.py` gera os arquivos que o GitHub Pages publica, e os arquivos `.html` **não contêm código**: só a estrutura da página e a referência aos arquivos de estilo (`.css`) e de código (`.js`).

```
InTrack/
├── build.py                    Gera o site a partir do código em src/
├── index.html                  GERADO: página inicial, leva ao cadastro
├── cadastro/ login/            GERADO: só o cadastro.html e o login.html
├── salto/                      GERADO: salto.html + estilo.css + medidor.js
├── corrida/                    GERADO: corrida.html + estilo.css + corrida_calculo.js + corrida.js
├── estilos/                    GERADO: CSS do cadastro e do login (cadastro.css)
├── scripts/                    GERADO: JavaScript compartilhado (supabase, protecao, cadastro, login)
├── imagens/                    Imagens do site (cena.png)
│
├── src/                        Código-fonte (é aqui que se edita)
│   ├── paginas/                HTML escrito em Python: inicio, cadastro, login
│   ├── estilos/                CSS escrito em Python: cadastro.py
│   ├── scripts/                JavaScript: cadastro, login, supabase, protecao
│   ├── comum/                  montar.py (gera HTML), estilo.py (gera CSS) e abas.py (abas de medida)
│   └── testes_fisicos/         Tudo de cada teste físico, junto
│       ├── salto/              pagina.py, estilo.py, medidor.js (cálculo, câmera e MediaPipe),
│       │                       teste_salto.js (testes) e salto.py (versão em Python, para vídeos gravados)
│       └── corrida/            pagina.py, estilo.py, corrida_calculo.js (cálculo), corrida.js (câmera e MediaPipe),
│                               teste_corrida.js (testes com um corredor simulado)
│
└── supabase/schema.sql         Tabelas e regras de segurança do banco
```

**Não edite os arquivos gerados** (os `.html`, `estilos/` e `scripts/`): eles são sobrescritos pelo `build.py`. Mude o código em `src/` e gere de novo. `imagens/` não é gerada: é só colocar as imagens lá.

## Como rodar

**Gerar as páginas** (só precisa de Python 3, sem instalar nada):
```
python build.py
```
Depois de gerar, envie os arquivos gerados junto com as mudanças em `src/`.

**Ver o site:** abra pela internet ou por um servidor local (a câmera só funciona em HTTPS ou em `localhost`). Exemplo: `npx serve .` na raiz do projeto.

**Testes do cálculo:**
```
node src/testes_fisicos/salto/teste_salto.js
node src/testes_fisicos/corrida/teste_corrida.js
```

**Script em Python do salto (vídeos gravados):**
```
pip install opencv-python mediapipe==0.10.21
python src/testes_fisicos/salto/salto.py caminho/do/video.mp4
```
Use Python 3.12 e o `mediapipe` 0.10.21. As versões novas removeram a API `mp.solutions`, usada pelo script.

## Como o salto é medido

A altura é calculada pelo tempo de voo: `altura = g · t² / 8`, com `g = 9,81 m/s²`. O MediaPipe localiza os tornozelos em cada quadro e o código identifica o momento em que os pés saem do chão e voltam.

Para um bom resultado:
- câmera parada, de preferência de lado;
- corpo inteiro e pés visíveis durante todo o salto;
- um salto por vídeo.

## Próximos passos

- Cadastro e perfil de atletas funcionando
- Publicações, seguidores, curtidas e comentários
- Banco de dados PostgreSQL (Supabase), com armazenamento de fotos e vídeos
- Medições de salto ligadas ao atleta e ao post, com gráfico de evolução

## Publicação

O site é publicado pelo GitHub Pages a partir da branch `main`, pasta raiz. Os arquivos gerados precisam estar commitados.



D3k1ngbr4b0%23%40
## Login e cadastro (Supabase)

- Contas, senhas e e-mails ficam no Supabase Auth; o e-mail é único (não dá para cadastrar de novo).
- O perfil (nome, @usuario único, esporte, nascimento) fica na tabela `perfis`, criada por `supabase/schema.sql`
  (rode uma vez em *SQL Editor*). As regras RLS fazem cada pessoa ver só o próprio perfil.
- `src/scripts/supabase.js` guarda a URL e a chave *publishable* (públicas). **Nunca** coloque a chave `secret`/`service_role` nem a senha do banco no código.
- Páginas: `cadastro/`, `login/` e `salto/` (protegida: sem login volta para `login/`).

## Análise de corrida

Na página de medidas há duas abas: **Salto vertical** e **Corrida**. A corrida usa o mesmo MediaPipe (pontos do corpo) e calcula, a partir de um vídeo de 8 a 15 segundos:

- **Cadência**, **tempo de contato** do pé e **diferença entre as pernas** (assimetria).
- **Vista lateral:** canela e posição do pé no contato (pisada à frente do corpo), flexão do joelho, tipo de pisada, inclinação do tronco e quanto o quadril sobe e desce.
- **Vista frontal (de frente ou de costas):** inclinação lateral da pelve, joelho para dentro e largura da pisada.
- **Ritmo (pace):** ao ar livre, pela velocidade com que a pessoa atravessa o quadro, usando a altura informada como régua (erro de uns 10%; precisa de câmera parada). Na esteira, calculado a partir da velocidade digitada.
- **Pontos de atenção** (bom, atenção, alerta) e **dicas** de como melhorar. São estimativas, não diagnóstico: os limites ficam em `LIMITES`, no começo de `src/testes_fisicos/corrida/corrida_calculo.js`.

Teste do cálculo: `node src/testes_fisicos/corrida/teste_corrida.js`.
