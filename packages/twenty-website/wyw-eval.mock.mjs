// wyw evaluates module-level code at build time, where Lingui macros have no
// runtime exports and next/font loaders only work inside Next's compiler
const toMessage = (strings, ...values) =>
  Array.isArray(strings)
    ? strings.reduce(
        (message, chunk, index) => message + String(values[index - 1]) + chunk,
      )
    : (strings?.message ?? strings?.id ?? '');

const renderNothing = () => null;

export const t = toMessage;
export const msg = (...args) => {
  const message = toMessage(...args);

  return { id: message, message };
};
export const defineMessage = msg;
export const plural = () => '';

export const Trans = renderNothing;
export const Plural = renderNothing;

const localFont = () => ({ className: '', variable: '', style: {} });

export default localFont;
