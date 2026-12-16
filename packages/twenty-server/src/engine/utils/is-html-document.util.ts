import { isString } from '@sniptt/guards';

export const isHtmlDocument = (value: unknown): value is string =>
  isString(value) && /^\s*<(!doctype\s+html|html)[\s>]/i.test(value);
