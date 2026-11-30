import { createRoot } from 'react-dom/client';
import 'twenty-ui/style.css';

import { OutlookAddinApp } from '../components/OutlookAddinApp';
import '../shared/i18n';
import { doNotTranslate } from '../shared/utils/doNotTranslate';
import './style.css';
import { isDefined } from 'twenty-shared/utils';

Office.onReady(() => {
  const rootElement = document.getElementById('root');

  if (!isDefined(rootElement)) {
    throw new Error(doNotTranslate('index.html has no #root element'));
  }

  createRoot(rootElement).render(<OutlookAddinApp />);
});
