import { t, setLang, lang, applyAll } from '../i18n.js';
import { createCityMap } from './cityMap.js';
import { VERSION_LABEL } from '../version.js';

const $ = (id) => document.getElementById(id);

const REGION_META = {
  easy: { color: 'var(--easy)', hex: '#4f9e4f' },
  medium: { color: 'var(--medium)', hex: '#d9b036' },
  hard: { color: 'var(--hard)', hex: '#c04434' },
  hell: { color: 'var(--hell)', hex: '#8a4fbf' }
};

export function initMenu(onStart) {
  applyAll();
  syncLangButtons();
  $('menu-version').textContent = VERSION_LABEL;

  const titleScreen = $('menu-title-screen');
  const mapScreen = $('menu-map-screen');
  let cityMap = null;

  function showMap() {
    titleScreen.classList.add('hidden');
    mapScreen.classList.remove('hidden');
    if (!cityMap) {
      cityMap = createCityMap($('city-map-canvas'), { onSelect: updateRegionPanel });
    }
  }

  function showTitle() {
    mapScreen.classList.add('hidden');
    titleScreen.classList.remove('hidden');
  }

  function updateRegionPanel(key) {
    const panel = $('region-panel');
    const empty = $('region-empty');
    if (!key) {
      panel.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    const ready = key === 'easy';
    empty.classList.add('hidden');
    panel.classList.remove('hidden');
    const meta = REGION_META[key];
    $('region-difficulty').textContent = `${t(`diff${cap(key)}`)} — ${t(`diff${cap(key)}Sub`)}`;
    $('region-difficulty').style.background = meta.hex;
    $('region-name').textContent = t(`region${cap(key)}Name`);
    $('region-name').style.color = meta.hex;
    $('region-desc').textContent = t(`diff${cap(key)}Desc`);
    $('region-scenario').textContent = ready ? t(`scenario${cap(key)}`) : `${t(`scenario${cap(key)}`)} (${t('comingSoon')})`;
    panel.style.borderColor = meta.hex;
    const btn = $('btn-start');
    btn.disabled = !ready;
    btn.style.opacity = ready ? '1' : '0.45';
    btn.textContent = ready ? t('startRun') : t('comingSoon');
  }

  function cap(s) {
    return s[0].toUpperCase() + s.slice(1);
  }

  function syncLangButtons() {
    const label = lang().toUpperCase().replace('-BR', '-BR');
    $('btn-lang').textContent = label;
    $('btn-lang-map').textContent = label;
  }

  function toggleLang() {
    setLang(lang() === 'pt-BR' ? 'en-US' : 'pt-BR');
    syncLangButtons();
    updateRegionPanel(cityMap ? cityMap.getSelected() : null);
  }

  $('btn-play').addEventListener('click', showMap);
  $('btn-back-title').addEventListener('click', showTitle);
  $('btn-lang').addEventListener('click', toggleLang);
  $('btn-lang-map').addEventListener('click', toggleLang);
  $('btn-start').addEventListener('click', () => {
    const sel = cityMap ? cityMap.getSelected() : null;
    if (sel && onStart) onStart(sel);
  });

  updateRegionPanel(null);
}
