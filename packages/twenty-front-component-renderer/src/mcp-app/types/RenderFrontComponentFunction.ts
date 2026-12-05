export type RenderFrontComponentFunction = (
  container: Element,
  props?: Record<string, unknown>,
) => void | Promise<void>;
