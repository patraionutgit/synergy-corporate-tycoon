import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './ui/theme.css';
import { App } from './ui/App';
import { bootGame, useGameStore } from './store/gameStore';

void bootGame();

// Dev-only handle for debugging in the browser console.
if (import.meta.env.DEV) (window as unknown as { synergy: typeof useGameStore }).synergy = useGameStore;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
