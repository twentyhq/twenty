export const PRIMITIVE_PREFIX = 'primitive_';
export const CLASS_SEPARATOR = '__';

export const getPrimitiveClassPrefix = (name: string) =>
  `${PRIMITIVE_PREFIX}${name}${CLASS_SEPARATOR}`;
