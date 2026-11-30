import { i18n } from '../shared/i18n';
import { parseAuthorizationResponse } from '../utils/parseAuthorizationResponse';

Office.onReady(() => {
  const response = parseAuthorizationResponse(window.location.search);

  document.body.textContent = i18n._('Returning to Outlook…');
  Office.context.ui.messageParent(JSON.stringify(response));
});
