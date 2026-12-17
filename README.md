# InTrack

Rede social para atletas, no estilo do Instagram: o atleta publica fotos e vídeos, segue outros atletas e acompanha a própria evolução com medições feitas por visão computacional.

> Projeto em desenvolvimento. Hoje existe apenas o medidor de salto vertical.

## Demonstração

https://andrefischerc-glitch.github.io/InTrack/

Abra a página, permita o acesso à câmera (ou envie um vídeo pronto) e grave um salto. O site mostra a altura, o tempo de voo, o melhor salto e o histórico de tentativas.

## Como o salto é medido

A altura é calculada pelo tempo de voo: `altura = g · t² / 8`, com `g = 9,81 m/s²`. O MediaPipe localiza os tornozelos em cada quadro e o código identifica o momento em que os pés saem do chão e voltam.

Para um bom resultado:
- câmera parada, de preferência de lado;
- corpo inteiro e pés visíveis durante todo o salto;
- um salto por vídeo.

## Estrutura

```
InTrack/
├── index.html              Página do medidor (publicada no GitHub Pages)
├── README.md
└── visao-computacional/
    ├── salto.py            Versão em Python, para testar com vídeos gravados
    └── teste_salto.js      Testes do cálculo do index.html
```

## Como rodar

**Site:** abra o `index.html` por um servidor local (a câmera só funciona em HTTPS ou em `localhost`). Exemplo: `npx serve .` na raiz do projeto.

**Testes do cálculo:**
```
cd visao-computacional
node teste_salto.js
```

**Script em Python:**
```
pip install opencv-python mediapipe==0.10.21
python visao-computacional/salto.py caminho/do/video.mp4
```
Use Python 3.12 e o `mediapipe` 0.10.21. As versões novas removeram a API `mp.solutions`, usada pelo script.

## Próximos passos

- Cadastro e perfil de atletas
- Publicações, seguidores, curtidas e comentários
- Banco de dados PostgreSQL (Supabase), com armazenamento de fotos e vídeos
- Medições de salto ligadas ao atleta e ao post, com gráfico de evolução

## Publicação

O site é publicado pelo GitHub Pages a partir da branch `main`, pasta raiz. O `index.html` precisa ficar na raiz do repositório.
