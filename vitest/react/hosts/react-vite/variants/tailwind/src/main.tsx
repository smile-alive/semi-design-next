// Layer order first, then Tailwind, then everything else, as the Tailwind section of the styling page prescribes
import './semi-layer.css';
import './tailwind.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root') as HTMLElement).render(<App />);
