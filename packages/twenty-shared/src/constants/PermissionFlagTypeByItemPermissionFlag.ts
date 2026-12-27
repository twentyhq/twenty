import { PermissionFlagType } from './PermissionFlagType';

// The role flag that grants each action, until roles can hold the actions themselves
export const PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG = {
  'workflow.read': PermissionFlagType.WORKFLOWS,
  'workflow.create': PermissionFlagType.WORKFLOWS,
  'workflow.update': PermissionFlagType.WORKFLOWS,
  'workflow.delete': PermissionFlagType.WORKFLOWS,
  'workflow.run': PermissionFlagType.WORKFLOWS,
  'logicFunction.read': PermissionFlagType.WORKFLOWS,
  'logicFunction.create': PermissionFlagType.WORKFLOWS,
  'logicFunction.update': PermissionFlagType.WORKFLOWS,
  'logicFunction.delete': PermissionFlagType.WORKFLOWS,
  'logicFunction.run': PermissionFlagType.WORKFLOWS,
} as const satisfies Record<string, PermissionFlagType>;
