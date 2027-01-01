import { WORKFLOW_TRIGGER_DEFAULT_NAMES } from 'twenty-shared/workflow';

export const DATABASE_TRIGGER_TYPES = [
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.created,
    type: 'DATABASE_EVENT',
    icon: 'IconPlaylistAdd',
    event: 'created',
  },
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.updated,
    type: 'DATABASE_EVENT',
    icon: 'IconRefreshDot',
    event: 'updated',
  },
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.deleted,
    type: 'DATABASE_EVENT',
    icon: 'IconTrash',
    event: 'deleted',
  },
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.upserted,
    type: 'DATABASE_EVENT',
    icon: 'IconPencilPlus',
    event: 'upserted',
  },
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.destroyed,
    type: 'DATABASE_EVENT',
    icon: 'IconTrashX',
    event: 'destroyed',
  },
  {
    defaultLabel: WORKFLOW_TRIGGER_DEFAULT_NAMES.DATABASE_EVENT.restored,
    type: 'DATABASE_EVENT',
    icon: 'IconRestore',
    event: 'restored',
  },
] as const;
