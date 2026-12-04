# ZOMBIE ADVENTURE: END OF THE WORLD

Jogo de sobrevivência em apocalipse zumbi, visual 2.5D, personagens humanoides
articulados (estilo Melon Sandbox) com movimentação em 16 direções e mira
independente (referência Project Zomboid).

Feito em **HTML5 + JavaScript puro** (Canvas 2D, sem build, sem dependências).
Roda no navegador de PC e celular — e é a base para o futuro APK via Capacitor.

## Versão

O contador de versão aparece no menu principal e no HUD (`v0.6.0 · etapas 1-3`).
A cada entrega nova, atualize `VERSION` em `js/version.js`.

## Como rodar

Qualquer servidor estático serve:

```bash
python3 -m http.server 8080
# abra http://localhost:8080 no navegador (no PC ou na rede local pelo celular)
```

## Estrutura

```
index.html              shell do jogo (menus, HUD, canvases)
css/style.css           identidade visual da UI
js/i18n.js              textos bilíngues (pt-BR padrão / en-US)
js/main.js              bootstrap
js/ui/menu.js           menu principal + seleção de região
js/ui/cityMap.js        mapa pixel art da cidade (procedural, regiões clicáveis)
js/game/engine.js       loop, câmera, renderização e transições
js/game/input.js        teclado/mouse + joysticks virtuais multi-touch
js/game/hud.js          HUD (vida, arma, munição, andar, botões)
js/game/world.js        tiles, colisão, portas, escadas, render 2.5D
js/game/player.js       jogador: movimento, mira, armas
js/game/effects.js      balas, faíscas
js/game/render/character.js   boneco articulado (IK braços/pernas, respiração)
js/game/scenarios/      cenários por dificuldade (casa implementada)
```

## Controles

| Ação            | Teclado/Mouse              | Toque                          |
|-----------------|----------------------------|--------------------------------|
| Mover           | WASD / setas               | joystick esquerdo              |
| Mirar           | mouse                      | joystick direito               |
| Atacar/atirar   | clique esquerdo / Espaço   | botão ATACAR                   |
| Interagir/abrir | E / clique direito         | botão ABRIR (contextual)       |
| Trocar arma     | Q / Tab / 1 / 2            | botão TROCAR                   |
| Recarregar      | R                          | automático ao esvaziar         |
| Correr          | Shift                      | joystick esquerdo no limite    |
| Pausar          | Esc / P                    | botão II                       |

## Status por etapa

1. [x] Mapa da cidade (pixel art) + seleção de dificuldades — **feito**
   - 4 regiões clicáveis: verde (fácil), amarela (médio), vermelha (difícil),
     roxa (infernal). O mapa é sempre o mesmo; a dificuldade muda o cenário.
2. [x] Primeiro cenário jogável: casa residencial americana (fácil) — **feito**
   - 2 andares, 6 cômodos, mobília, portas que abrem, janelas, escada
     funcional, quintal, varanda, cerca e árvores.
3. [x] Movimentação e animações do jogador — **feito**
   - 16 direções de corpo, braços independentes seguindo a mira (IK de
     dois ossos), cabeça que acompanha a mira, postura de guarda parado com
     respiração, ciclo de caminhada/corrida com joelhos e passos.
   - Armas posicionadas: pistola na cintura quando a faca está equipada;
     machete (com bainha) nas costas quando a pistola está equipada.
   - Disparo com recuo/flash e golpe de machete com rastro.
4. [ ] Zumbis normais (IA, percepção, ataque).
5. [ ] Sobreviventes inimigos (comum / esperto / veterano).
6. [ ] Zumbis mutantes e grotescos (gordo/explosivo, rápido, forte).
7. [ ] Cenários das outras dificuldades (casa com quintal, complexo
       industrial, bairro residencial).
8. [ ] Integração final, balanceamento, áudio, polimento.

> As regiões média/difícil/infernal aparecem no mapa com o cenário descrito e
> o botão "EM BREVE" até as etapas 7 serem implementadas.

## Personagens (render/character.js)

Renderizador pseudo-3D próprio: pernas/braços são posicionados no plano do
solo com alturas projetadas para a tela (visão alta tipo Project Zomboid), com:

- IK de dois ossos em braços e pernas (ombro/cotovelo/mão, quadril/joelho/pé);
- corpo em 16 direções quantizadas; mira em ângulo livre 360°;
- cabeça gira em direção à mira (limitada ao pescoço);
- camadas corrigidas por direção (braços atrás do tronco ao mirar para cima);
- armas desenhadas nas mãos ou nos locais de descanso (cintura/costas).

O mesmo rig será reutilizado para zumbis e sobreviventes com paletas e
parâmetros de postura/marcha próprios (curvado, arrastado, obeso, etc.).

## Futuro APK (Capacitor)

O projeto é 100% estático e já preparado para mobile (viewport, safe-areas,
touch multi-pointer, sem build step). Para gerar o APK depois:

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Zombie Adventure" com.seunome.zombieadventure --web-dir=.
npx cap add android
npx cap open android   # build do APK pelo Android Studio
```
