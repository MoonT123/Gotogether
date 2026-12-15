<<<<<<< HEAD

import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App.jsx';
=======
import React from 'react';
import { createRoot } from 'react-dom/client';

import Root from './admin/Root.jsx';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
<<<<<<< HEAD
    <App />
=======
    <Root />
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  </React.StrictMode>
);
