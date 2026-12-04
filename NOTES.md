# NOTAS DE DESENVOLVIMENTO — ZOMBIE ADVENTURE: END OF THE WORLD

Registro interno de bugs pendentes, decisões e ideias. Manter atualizado a cada entrega.

## Bugs pendentes

### Porta (prioridade média — usuário disse que dá pra ignorar por enquanto, v0.5.1)
- A porta aberta ainda "buga" visualmente segundo o usuário (mesmo após o redesenho
  da folha-panela em v0.5.1: face larga + painéis + maçaneta + swing a -0.6 rad).
- Possíveis causas a investigar no futuro:
  - Folha abre para "dentro da tela" em alguns quadrantes e fica em foreshortening
    (quase de perfil) dependendo da orientação da parede — avaliar desenhar a folha
    como sprite fixo por orientação (estilo RPG Maker/Zomboid) em vez de geometria.
  - Batentes (2 posts escuros 3px) ainda podem ler como "palitos" — considerar
    moldura/batente mais grossa com face clara + cap.
  - Portas verticais ('v') têm só 1 tile de largura — a folha pode invadir o tile
    vizinho e conflitar com paredes adjacentes.
  - Fade ao cruzar funciona, mas o batente esmaece junto — talvez manter batente
    opaco e esmaecer só a folha.
- Como reproduzir: abrir porta interna 'h' (tile 12,13 térreo) e comparar com
  porta da frente (19-20,20). Prints do usuário: 061710 (porta flutuando).

## Feito (histórico curto)
- v0.8.0: REDO DA ARTE EM PIXEL — render inteiro em buffer de baixa resolução
  (fator 2) com upscale nearest-neighbor (tudo vira pixel chunky, cena inteira
  na mesma escala); personagem com contornos escuros (#20201c) em pernas,
  braços, torso e cabeça; cabeça maior (5.1 + outline 5.9); paleta de contraste
  (jaqueta #4d6636, calça #4a4454, pele #e0ac7e); pistola e facão chunky com
  contorno. Verificado: blocos 2x2 uniformes (98.5%), pistola apontando certo,
  bainha conectada, sem membros flutuantes.
- v0.7.0: TELHADO dinâmico (aparece quando o player está fora no térreo, some ao
  entrar — estilo Zomboid), paredes 26px de altura com fade ajustado, carcaça de
  carro enferrujada + lixeiras + arbustos no quintal, drawBox com mais volume.
- v0.6.0: evolução visual de texturas (siding, pisos, móveis detalhados, árvores em camadas).
- v0.5.0: crash TAU (world.js), grip da pistola dinâmico, bainha/coldre conectados,
  z-order (player ordenado com móveis, antes das paredes), pasta prints/.
- v0.5.1: 2º andar com gramado em céu aberto (VOID→grama, colisão mantida),
  folha da porta redesenhada, fade ao cruzar porta, tapetes com cor certa e
  sempre sob o player.

## Direção de arte (referência: prints/REFERENCIA_ARTE.png)
- Pixel art chunky, perspectiva 2.5D top-down, cores terrosas.
- Personagens e móveis com formas bem legíveis, sombreamento simples.
- Sombra suave direcionada (sudeste), iluminação quente ambiente.

## Roadmap (etapas do usuário)
1. ✅ Mapa da cidade + dificuldades
2. ✅ Primeiro cenário jogável (casa)
3. ✅ Movimentação/animações do jogador
4. ⬜ Zumbis normais (SILHOUETAS DIFERENTES do player — pedido explícito)
5. ⬜ Sobreviventes hostis
6. ⬜ Variações de zumbis + níveis de IA
7. ⬜ Cenários das outras dificuldades (médio/difícil/infernal)
8. ⬜ Integração e testes

## Decisões do usuário
- HTML5 + JS puro (sem build), futuro APK via Capacitor.
- Touch + teclado/mouse.
- PT-BR padrão, EN opcional.
- Não começar inimigos antes de resolver bugs visuais do player (v0.4.x) — RESOLVIDO em v0.5.x.
- Zumbis devem ter silhuetas diferentes do rig humano (não usar o mesmo boneco).
- Sempre entregar link do Pages + versão a cada rodada.
