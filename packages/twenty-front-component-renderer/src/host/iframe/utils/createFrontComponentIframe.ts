import { FRONT_COMPONENT_IFRAME_SANDBOX_PERMISSIONS } from '@/host/iframe/constants/FrontComponentIframeSandboxPermissions';

export const createFrontComponentIframe = ({
  iframeDocument,
  title,
}: {
  iframeDocument: string;
  title: string;
}): HTMLIFrameElement => {
  const iframe = document.createElement('iframe');

  iframe.setAttribute('sandbox', FRONT_COMPONENT_IFRAME_SANDBOX_PERMISSIONS);
  iframe.title = title;
  iframe.style.display = 'block';
  iframe.style.width = '100%';
  iframe.style.height = '0';
  iframe.style.minHeight = '100%';
  iframe.style.border = 'none';
  iframe.srcdoc = iframeDocument;

  return iframe;
};
