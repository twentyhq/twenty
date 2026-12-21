import { type CommandMenuItemSection } from '@/command-menu-item/types/CommandMenuItemSection';

export const COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER = [
  'SELECTION',
  'CURRENT_VIEW',
  'THIS_OBJECT',
  'WORKSPACE',
  'GO_TO',
  'SETTINGS',
  'CREATE_RECORD',
  'DEVELOPER',
  'INBOX',
  'ASK_AI',
  'SEARCH',
] as const satisfies readonly CommandMenuItemSection[];
