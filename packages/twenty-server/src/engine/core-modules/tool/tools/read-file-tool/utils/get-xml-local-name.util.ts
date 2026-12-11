export const getXmlLocalName = (qualifiedName: string): string =>
  qualifiedName.slice(qualifiedName.indexOf(':') + 1);
