export const sortAppEventsByLabel = <TAppEvent extends { label: string }>(
  appEvents: TAppEvent[],
): TAppEvent[] =>
  [...appEvents].sort((left, right) => left.label.localeCompare(right.label));
