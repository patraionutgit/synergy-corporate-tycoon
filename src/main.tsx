import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './ui/theme.css';
import { App } from './ui/App';
import { bootGame, resumeFromBackground, useGameStore } from './store/gameStore';

void bootGame();

// Dev-only handle for debugging in the browser console.
if (import.meta.env.DEV) Object.assign(window, { synergy: useGameStore, synergyResume: resumeFromBackground });

// UI drawn at 80 %: newer WebViews size a zoomed 100 % root to the screen, older ones
// shrink it too, so stretch it back there.
const rootEl = document.getElementById('root')!;
const fitRoot = () => {
  rootEl.style.height = '';
  if (rootEl.getBoundingClientRect().height < window.innerHeight - 2) rootEl.style.height = '125%';
};
fitRoot();
window.addEventListener('resize', fitRoot);

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
