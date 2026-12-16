import React from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';

import Root from './admin/Root.jsx';
import './styles/global.css';
import './styles/site.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
