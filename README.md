# 🎆 Bingo de Réveillon

Sorteador de bingo para jogar com os amigos: um aparelho (celular, PC ou TV) sorteia e cada um marca na sua cartela de papel.

**Jogar:** https://murilodutra2.github.io/bingo-reveillon/

## O que faz

- Sorteia de 1 a 75 sem repetir (o intervalo pode ser mudado em **⚙ Números**)
- Fala cada número em português com voz gravada no TTSMaker (pasta `audios/`), com bordões de apresentador de auditório; dá para trocar pela voz do aparelho
- Sorteio manual (botão ou barra de espaço) ou automático, de 5 a 20 segundos
- Confere os números de quem gritou BINGO
- Contagem para a meia-noite e fogos
- Guarda a rodada se a página for recarregada

A conferência diz se os números digitados já saíram. Se eles formam linha ou cartela cheia, quem confere é a turma.

## Rodar no computador

Abra o arquivo `index.html` no navegador. Não precisa instalar nada.

## Testes

```
node --test
```
