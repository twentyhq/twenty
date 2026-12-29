export type CallingApplicationScope =
  | { type: 'all' }
  | { type: 'own'; applicationId: string };
