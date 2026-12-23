import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';

export type InheritedLimit =
  | { type: 'agent'; agentId: string }
  | { type: 'application'; applicationId: string }
  | { type: 'scope'; runtimeLimitingRole: RuntimeLimitingRole };
