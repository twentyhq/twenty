const VISIBLE_PREFIX_LENGTH = 4;

const VISIBLE_SUFFIX_LENGTH = 3;

export const maskWhatsappPhoneHandle = (handle: string): string => {
  const maskedLength =
    handle.length - VISIBLE_PREFIX_LENGTH - VISIBLE_SUFFIX_LENGTH;

  if (maskedLength <= 0) {
    return handle;
  }

  return `${handle.slice(0, VISIBLE_PREFIX_LENGTH)}${'*'.repeat(maskedLength)}${handle.slice(-VISIBLE_SUFFIX_LENGTH)}`;
};
