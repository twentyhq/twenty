export const getFrontComponentSharedRuntimeFrameName = (): string | null =>
  new URLSearchParams(window.location.hash.slice(1)).get('runtime');
