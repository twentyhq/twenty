import { createRoot } from 'react-dom/client';
import 'twenty-ui/style.css';

import { OutlookAddinApp } from '../components/OutlookAddinApp';
import '../shared/i18n';
import './style.css';
import { isDefined } from 'twenty-shared/utils';

Office.onReady(() => {
  const rootElement = document.getElementById('root');

  if (isDefined(rootElement)) {
    createRoot(rootElement).render(<OutlookAddinApp />);
  }
});
