export type KeyValueStore = {
  get: (key: string) => Promise<unknown>;
};
