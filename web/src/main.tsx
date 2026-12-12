import {createRoot} from 'react-dom/client';
import App from './App.tsx';
// Fonts: self-hosted in public/fonts, declared and preloaded in index.html.
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
