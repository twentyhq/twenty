// Register on the purifier as an uponSanitizeAttribute hook: http-equiv="refresh" can redirect the reader.
export const keepOnlyContentTypeHttpEquiv = (
  node: { nodeName: string },
  attribute: { attrName: string; attrValue: string; keepAttr: boolean },
): void => {
  if (
    node.nodeName === 'META' &&
    attribute.attrName === 'http-equiv' &&
    attribute.attrValue.trim().toLowerCase() !== 'content-type'
  ) {
    attribute.keepAttr = false;
  }
};
