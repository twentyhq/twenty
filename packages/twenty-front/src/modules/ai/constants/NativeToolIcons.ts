import { type IconComponent, IconBook, IconBook2 } from 'twenty-ui/icon';

// tools served by the agent runtime itself, so they have no tool index entry to carry an icon
export const NATIVE_TOOL_ICONS = new Map<string, IconComponent>([
  ['learn_tools', IconBook2],
  ['load_skills', IconBook],
]);
