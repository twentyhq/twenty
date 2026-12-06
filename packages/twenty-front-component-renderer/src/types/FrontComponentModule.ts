export type FrontComponentModule = {
  // Already-built components expect the container as their first argument.
  default: (
    container: Element,
    props?: Record<string, unknown>,
  ) => void | Promise<void>;
};
