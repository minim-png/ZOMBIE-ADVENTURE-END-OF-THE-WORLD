const STRINGS = {
  'pt-BR': {
    gameTitleTop: 'ZOMBIE ADVENTURE',
    gameTitleBottom: 'END OF THE WORLD',
    tagline: 'Sobreviva. A cidade caiu.',
    menuPlay: 'JOGAR',
    menuFooter: 'Um jogo de sobrevivência em apocalipse zumbi',
    back: 'Voltar',
    cityName: 'RIDGEWOOD FALLS',
    mapSubtitle: 'Escolha uma região no mapa — a dificuldade define o cenário e os desafios da partida',
    selectRegion: 'Toque em uma região do mapa',
    scenarioLabel: 'CENÁRIO',
    startRun: 'INICIAR PARTIDA',
    comingSoon: 'EM BREVE',
    diffEasy: 'Fácil',
    diffMedium: 'Médio',
    diffHard: 'Difícil',
    diffHell: 'Infernal',
    diffEasySub: 'SOBREVIVÊNCIA BÁSICA',
    diffMediumSub: 'SOBREVIVENTES HOSTIS',
    diffHardSub: 'MUTANTES E ESPERTOS',
    diffHellSub: 'VETERANOS E ABOMINAÇÕES',
    diffEasyDesc: 'Apenas zumbis normais: lentos, burros e fracos. Ideal para aprender os controles e explorar com calma.',
    diffMediumDesc: 'Zumbis comuns e sobreviventes hostis armados com facas, porretes e machados. Ameaças humanas entram em cena.',
    diffHardDesc: 'Zumbis mutantes mais resistentes e sobreviventes espertos, com melhor posicionamento e pistolas.',
    diffHellDesc: 'Mutantes grotescos e sobreviventes veteranos com fuzis, precisão letal e combate corpo a corpo impecável.',
    scenarioEasy: 'Casa residencial americana',
    scenarioMedium: 'Casa com garagem, varanda e quintal',
    scenarioHard: 'Complexo industrial (fábrica, galpão e hangar)',
    scenarioHell: 'Bairro residencial americano',
    regionEasyName: 'Maple Hills',
    regionMediumName: 'Centro Comercial',
    regionHardName: 'Distrito Ironworks',
    regionHellName: 'Bairro St. Mary',
    paused: 'PAUSADO',
    resume: 'CONTINUAR',
    quitToMap: 'SAIR PARA O MAPA',
    swapWeapon: 'TROCAR',
    interact: 'ABRIR',
    attack: 'ATACAR',
    weaponMachete: 'MACHETE',
    weaponPistol: 'PISTOLA',
    floorGround: 'TÉRREO',
    floorUp: '2º ANDAR',
    ammoInfinite: '∞',
    controlsHint: 'WASD mover · Mouse mirar · Clique/Espaço atacar · E interagir · Q/1/2 trocar arma'
  },
  'en-US': {
    gameTitleTop: 'ZOMBIE ADVENTURE',
    gameTitleBottom: 'END OF THE WORLD',
    tagline: 'Survive. The city has fallen.',
    menuPlay: 'PLAY',
    menuFooter: 'A zombie apocalypse survival game',
    back: 'Back',
    cityName: 'RIDGEWOOD FALLS',
    mapSubtitle: 'Pick a region on the map — difficulty sets the scenario and the challenges',
    selectRegion: 'Tap a region on the map',
    scenarioLabel: 'SCENARIO',
    startRun: 'START RUN',
    comingSoon: 'COMING SOON',
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffHard: 'Hard',
    diffHell: 'Hellish',
    diffEasySub: 'BASIC SURVIVAL',
    diffMediumSub: 'HOSTILE SURVIVORS',
    diffHardSub: 'MUTANTS AND CLEVER ONES',
    diffHellSub: 'VETERANS AND ABOMINATIONS',
    diffEasyDesc: 'Only normal zombies: slow, dumb and weak. Perfect to learn the controls and explore at your own pace.',
    diffMediumDesc: 'Common zombies plus hostile survivors armed with knives, bats and axes. Human threats join the fight.',
    diffHardDesc: 'Tougher mutant zombies and clever survivors with better positioning and pistols.',
    diffHellDesc: 'Grotesque mutants and veteran survivors with rifles, lethal accuracy and flawless melee combat.',
    scenarioEasy: 'American suburban house',
    scenarioMedium: 'House with garage, porch and yard',
    scenarioHard: 'Industrial complex (factory, warehouse, hangar)',
    scenarioHell: 'American residential neighborhood',
    regionEasyName: 'Maple Hills',
    regionMediumName: 'Downtown',
    regionHardName: 'Ironworks District',
    regionHellName: 'St. Mary District',
    paused: 'PAUSED',
    resume: 'RESUME',
    quitToMap: 'QUIT TO MAP',
    swapWeapon: 'SWAP',
    interact: 'OPEN',
    attack: 'ATTACK',
    weaponMachete: 'MACHETE',
    weaponPistol: 'PISTOL',
    floorGround: 'GROUND FLOOR',
    floorUp: '2ND FLOOR',
    ammoInfinite: '∞',
    controlsHint: 'WASD move · Mouse aim · Click/Space attack · E interact · Q/1/2 swap weapon'
  }
};

let current = localStorage.getItem('zaew_lang') || 'pt-BR';

export function t(key) {
  return (STRINGS[current] && STRINGS[current][key]) ?? STRINGS['pt-BR'][key] ?? key;
}

export function lang() {
  return current;
}

export function setLang(l) {
  if (!STRINGS[l]) return;
  current = l;
  localStorage.setItem('zaew_lang', l);
  document.documentElement.lang = l;
  applyAll();
}

export function applyAll() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}
