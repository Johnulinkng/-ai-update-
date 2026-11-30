import {createRoot} from 'react-dom/client';
import './globals.css';
import Home from './page';

const root = document.getElementById('root');
if (!root) throw new Error('Application mount point is missing.');

createRoot(root).render(<Home />);
