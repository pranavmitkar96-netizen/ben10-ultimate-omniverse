import { createRoot } from 'react-dom/client';
import App from './App';
import { useGameStore } from './game/core/Store';
import './styles.css';

// Exposed for debugging and the automated browser smoke test.
(window as unknown as { __BEN10__: typeof useGameStore }).__BEN10__ = useGameStore;

const container = document.getElementById('root');
if (!container) throw new Error('Root element missing');

createRoot(container).render(<App />);
