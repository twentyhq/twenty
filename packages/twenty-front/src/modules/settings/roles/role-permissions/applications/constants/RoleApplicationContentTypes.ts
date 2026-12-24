import { type ApplicationContentType } from '@/settings/applications/types/ApplicationContentType';

export const ROLE_APPLICATION_CONTENT_TYPES = [
  'logicFunctions',
  'agents',
  'skills',
  'mcpServers',
] as const satisfies ApplicationContentType[];
