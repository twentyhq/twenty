import { APP_PATH_OPTION } from '@/catalog/constants/app-path-option.constant';
import { APP_PRUNE_OPTIONS } from '@/catalog/constants/app-prune-options.constant';
import { type TargetCommandDefinition } from '@/catalog/types/command-definition.type';

export const APP_PLAN_COMMAND_DEFINITION: TargetCommandDefinition = {
  path: ['app', 'plan'],
  description:
    'Build the app and preview metadata changes without applying them',
  options: [APP_PATH_OPTION, ...APP_PRUNE_OPTIONS],
  examples: [
    'twenty app plan --remote dev',
    'twenty app plan --path ./apps/billing --no-prune --json',
    'twenty app plan --prune',
  ],
  outputModes: ['human', 'json'],
  writes: false,
  needsProject: true,
  needsTarget: true,
  requiredPermissions: ['APPLICATIONS'],
  load: async () =>
    (await import('@/commands/app/plan/run-app-plan-command'))
      .runAppPlanCommand,
};
