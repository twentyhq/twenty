// Never allow-same-origin: the opaque origin keeps the component away from Twenty's cookies, storage and DOM
export const FRONT_COMPONENT_IFRAME_SANDBOX_PERMISSIONS = [
  'allow-scripts',
  'allow-forms',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-downloads',
].join(' ');
