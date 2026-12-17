// wyw evaluates module-level code at build time, where Lingui macros have no
// runtime exports and no locale is active
const toMessage = (stringsOrDescriptor, ...values) => {
  if (Array.isArray(stringsOrDescriptor)) {
    return stringsOrDescriptor.reduce(
      (message, chunk, index) => message + String(values[index - 1]) + chunk,
    );
  }

  return stringsOrDescriptor?.message ?? stringsOrDescriptor?.id ?? '';
};

const renderNothing = () => null;

export const t = toMessage;
export const msg = (...args) => {
  const message = toMessage(...args);

  return { id: message, message };
};
export const defineMessage = msg;
export const ph = (value) => value;
export const plural = () => '';
export const select = () => '';
export const selectOrdinal = () => '';

export const Trans = renderNothing;
export const Plural = renderNothing;
export const Select = renderNothing;
export const SelectOrdinal = renderNothing;
export const useLingui = () => ({ t: toMessage });

export const i18n = { _: toMessage, t: toMessage };
export const setupI18n = () => i18n;
