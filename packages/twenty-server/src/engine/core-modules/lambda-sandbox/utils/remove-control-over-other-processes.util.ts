// The permission model does not cover signals, so the child could otherwise kill its parent or open its debugger
export const removeControlOverOtherProcesses = (): void => {
  for (const processControl of [
    'kill',
    '_kill',
    '_debugProcess',
    '_debugEnd',
  ]) {
    Reflect.deleteProperty(process, processControl);
  }

  Reflect.deleteProperty(process.getBuiltinModule('node:os'), 'setPriority');
};
