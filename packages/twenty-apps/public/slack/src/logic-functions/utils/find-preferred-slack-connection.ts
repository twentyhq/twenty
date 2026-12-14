export const findPreferredSlackConnection = <
  TConnection extends { scope: string },
>(
  connections: TConnection[],
): TConnection | undefined =>
  connections.find(({ scope }) => scope === 'WORKSPACE') ?? connections[0];
