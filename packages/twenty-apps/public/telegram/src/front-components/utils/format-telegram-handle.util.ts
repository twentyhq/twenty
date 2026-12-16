export const formatTelegramHandle = (handle: string): string =>
  /^\d+$/.test(handle) ? handle : `@${handle}`;
