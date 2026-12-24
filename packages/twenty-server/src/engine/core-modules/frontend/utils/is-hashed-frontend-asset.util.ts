export const isHashedFrontendAsset = (relativePath: string): boolean =>
  /^assets\/.+-[\w-]{8}\.\w+$/.test(relativePath);
