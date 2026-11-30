import { createRoot } from 'react-dom/client';
import 'twenty-ui/style.css';

import { OutlookAddinApp } from '../components/OutlookAddinApp';
import '../shared/i18n';
import './style.css';

Office.onReady(() => {
  const rootElement = document.getElementById('root');

  if (rootElement !== null) {
    createRoot(rootElement).render(<OutlookAddinApp />);
  }
});
