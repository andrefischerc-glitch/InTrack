# InTrack

Rede social para atletas, no estilo do Instagram: o atleta publica fotos e vídeos, segue outros atletas e acompanha a própria evolução com medições feitas por visão computacional.

> Projeto em desenvolvimento. Hoje existem cadastro e login, o medidor de salto vertical e a análise de corrida.

## Demonstração

https://andrefischerc-glitch.github.io/InTrack/

O site abre no cadastro. Por enquanto, **Criar conta** leva direto à tela de salto: abra a câmera (ou envie um vídeo pronto) e grave um salto. O site mostra a altura, o tempo de voo, o melhor salto e o histórico de tentativas.

## Como o projeto é organizado

O que se edita fica em `codigos/`; o que o site publica é gerado em `site/` pelo `build.py`. As páginas são escritas em **Python** e os arquivos `.html` gerados **não contêm código**: só a estrutura da página e a referência aos arquivos de estilo (`.css`) e de código (`.js`).

```
InTrack/
├── build.py                        Gera o site a partir de codigos/
├── index.html                      GERADO: página inicial, leva ao cadastro
├── imagens/                        Imagens do site (cena.png); o build.py copia para site/imagens/
│
├── codigos/                        Código-fonte (é aqui que se edita)
│   ├── comum/                      usado por todas as telas: montar.py (gera HTML), estilo.py (gera CSS),
│   │                               partes.py (seta dos botões, lista de esportes), supabase.js e protecao.js,
│   │                               app.py (menu Feed/Testes/Perfil/Publicar e a coluna do app, do perfil e dos testes)
│   ├── inicio/                     pagina.py: o index.html da raiz
│   ├── conta/                      estilo.py (visual do cadastro e do login) e partes.py (campos e ilustração)
│   │   ├── cadastro/               pagina.py e cadastro.js
│   │   └── login/                  pagina.py e login.js
│   ├── perfil/                     pagina.py, estilo.py e perfil.js (carrega, edita o perfil e troca o banner)
│   ├── feed/                       pagina.py, estilo.py e feed.js (abas Seguindo, Treinadores, Clubes, Em alta; posts de exemplo)
│   ├── configuracoes/              pagina.py, estilo.py e configuracoes.js (dados pessoais, contato, vídeos dos testes, senha; abre pelo menu da engrenagem)
│   └── testes_fisicos/             abas.py (abas Salto / Corrida) e uma pasta por teste
│       ├── salto/                  pagina.py, estilo.py e medidor.js (cálculo, câmera e MediaPipe)
│       └── corrida/                pagina.py, estilo.py, corrida_calculo.js (cálculo) e corrida.js (câmera e MediaPipe)
│
├── testes_automaticos/             Testes do cálculo, rodam no Node (não confundir com os testes físicos)
│                                   teste_salto.js e teste_corrida.js (com um corredor simulado)
├── ferramentas/                    Usadas só no computador, não fazem parte do site
│                                   celular.html (vê uma página como no celular) e salto.py (salto em vídeo gravado)
│
├── site/                           GERADO: o que o GitHub Pages publica
│   ├── conta/                      cadastro.html e login.html
│   ├── perfil/                     perfil.html
│   ├── feed/                       feed.html
│   ├── configuracoes/              configuracoes.html
│   ├── testes-fisicos/             salto.html e corrida.html
│   ├── estilos/                    um .css por tela
│   ├── scripts/                    todos os .js
│   └── imagens/                    cópia de imagens/
│
├── docs/                           Guia de estilo (guia-de-estilo.html)
└── supabase/schema.sql             Tabelas e regras de segurança do banco
```

**Não edite o que é gerado** (`index.html` e a pasta `site/`): o `build.py` sobrescreve. Mude o código em `codigos/` (ou as imagens em `imagens/`) e gere de novo.

**Página nova:** crie uma pasta em `codigos/` com `pagina.py` (e `estilo.py`, se tiver visual próprio) e coloque a página na lista `PAGINAS` do `build.py`. Uma tela não importa nada de outra: o que for usado por mais de uma vai para `comum/` (ou para a pasta do grupo, como `conta/`). No `pagina.py`, `DESTINO` diz onde o `.html` é gerado, `ESTILO` dá o nome do `.css` e `SCRIPTS` lista os `.js` que ela usa (caminhos dentro de `codigos/`).

## Como rodar

**Gerar as páginas** (só precisa de Python 3, sem instalar nada):
```
python build.py
```
Depois de gerar, envie os arquivos gerados (`index.html` e `site/`) junto com as mudanças em `codigos/`.

**Ver o site:** abra pela internet ou por um servidor local (a câmera só funciona em HTTPS ou em `localhost`). Exemplo: `npx serve .` na raiz do projeto.

**Ver como fica no celular:** abra `ferramentas/celular.html` no navegador. Ele mostra o perfil num celular de 390 × 844, funcionando. Para outra página: `ferramentas/celular.html?pagina=conta/cadastro.html` (caminho dentro de `site/`).

**Testes do cálculo:**
```
node testes_automaticos/teste_salto.js
node testes_automaticos/teste_corrida.js
```

**Script em Python do salto (vídeos gravados):**
```
pip install opencv-python mediapipe==0.10.21
python ferramentas/salto.py caminho/do/video.mp4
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

## Login e cadastro (Supabase)

- Contas, senhas e e-mails ficam no Supabase Auth; o e-mail é único (não dá para cadastrar de novo).
- O perfil (nome, @usuario único, esporte, nascimento) fica na tabela `perfis`, criada por `supabase/schema.sql`
  (rode uma vez em *SQL Editor*). As regras RLS fazem cada pessoa ver só o próprio perfil.
- `codigos/comum/supabase.js` guarda a URL e a chave *publishable* (públicas). **Nunca** coloque a chave `secret`/`service_role` nem a senha do banco no código.
- Páginas: `site/conta/cadastro.html`, `site/conta/login.html`, `site/feed/feed.html`, `site/perfil/perfil.html`, `site/configuracoes/configuracoes.html` e os testes físicos em `site/testes-fisicos/` (protegidos: sem login voltam para o login, e depois de entrar voltam para a página de onde vieram).
- Perfil: nome, @usuario, esporte, modalidade, cidade e bio são editados em **Editar perfil**. O banner vai para o Storage (bucket `banners`, uma pasta por pessoa), reduzido no navegador para no máximo 1500 × 750 antes de enviar. As colunas e o bucket estão no fim de `supabase/schema.sql`. Números, recordes e publicações do perfil ainda são exemplo.
- Vídeos dos testes físicos: tabela `testes` e bucket **privado** `testes` (uma pasta por pessoa; o site mostra os vídeos por link temporário). Em **Configurações > Testes físicos** cada vídeo fica privado ou público, e até 3 públicos ficam em destaque no perfil (o limite é conferido no banco).
- Publicações e comentários: botão **Publicar** do menu (janela em `codigos/comum/publicar.py` e `publicar.js`), tabelas `posts` e `comentarios` e bucket **privado** `posts`. Por enquanto cada pessoa vê só as próprias publicações, na grade do perfil (`codigos/perfil/posts.js`); ao abrir uma, dá para comentar e apagar.

## Análise de corrida

Na página de medidas há duas abas: **Salto vertical** e **Corrida**. A corrida usa o mesmo MediaPipe (pontos do corpo) e calcula, a partir de um vídeo de 8 a 15 segundos:

- **Cadência**, **tempo de contato** do pé e **diferença entre as pernas** (assimetria).
- **Vista lateral:** canela e posição do pé no contato (pisada à frente do corpo), flexão do joelho, tipo de pisada, inclinação do tronco e quanto o quadril sobe e desce.
- **Vista frontal (de frente ou de costas):** inclinação lateral da pelve, joelho para dentro e largura da pisada.
- **Ritmo (pace):** ao ar livre, pela velocidade com que a pessoa atravessa o quadro, usando a altura informada como régua (erro de uns 10%; precisa de câmera parada). Na esteira, calculado a partir da velocidade digitada.
- **Pontos de atenção** (bom, atenção, alerta) e **dicas** de como melhorar. São estimativas, não diagnóstico: os limites ficam em `LIMITES`, no começo de `codigos/testes_fisicos/corrida/corrida_calculo.js`.

Teste do cálculo: `node testes_automaticos/teste_corrida.js`.
