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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
