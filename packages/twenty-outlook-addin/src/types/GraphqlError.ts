export type GraphqlError = {
  message: string;
  extensions?: { code?: string; userFriendlyMessage?: string };
};
