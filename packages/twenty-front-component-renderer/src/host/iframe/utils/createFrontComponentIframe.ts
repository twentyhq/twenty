// Never allow-same-origin: the opaque origin keeps the component away from Twenty's cookies, storage and DOM
const FRONT_COMPONENT_IFRAME_SANDBOX_PERMISSIONS = [
  'allow-scripts',
  'allow-forms',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-downloads',
].join(' ');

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
