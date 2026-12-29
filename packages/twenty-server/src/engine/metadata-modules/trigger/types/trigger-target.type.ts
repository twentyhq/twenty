export type TriggerTarget =
  | { kind: 'logicFunction'; id: string }
  | { kind: 'agent'; id: string }
  | { kind: 'workflow'; id: string };
