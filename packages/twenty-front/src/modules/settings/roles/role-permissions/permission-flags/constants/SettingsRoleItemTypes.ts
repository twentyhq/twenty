import { SETTINGS_ROLE_ITEM_ACTIONS } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemActions';
import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import {
  type IconComponent,
  IconAddressBook,
  IconBrandTypescript,
  IconLayoutDashboard,
  IconLayoutSidebar,
  IconLego,
  IconPuzzle,
  IconSettingsAutomation,
  IconTable,
  IconWebhook,
} from 'twenty-ui/icon';

export type SettingsRoleItemTypeAction = {
  itemPermissionFlag: ItemPermissionFlagType;
  label: MessageDescriptor;
  Icon: IconComponent;
};

export type SettingsRoleItemType = {
  key: string;
  label: MessageDescriptor;
  Icon: IconComponent;
  actions: SettingsRoleItemTypeAction[];
};

export const SETTINGS_ROLE_ITEM_TYPES: SettingsRoleItemType[] = [
  {
    key: 'workflow',
    label: msg`Workflows`,
    Icon: IconSettingsAutomation,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_READ,
        ...SETTINGS_ROLE_ITEM_ACTIONS.read,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_RUN,
        ...SETTINGS_ROLE_ITEM_ACTIONS.run,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.createPrivate,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WORKFLOW_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'agent',
    label: msg`Agents`,
    Icon: IconLego,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_READ,
        ...SETTINGS_ROLE_ITEM_ACTIONS.read,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_RUN,
        ...SETTINGS_ROLE_ITEM_ACTIONS.run,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_CREATE_PRIVATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.createPrivate,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.AGENT_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'logicFunction',
    label: msg`Functions`,
    Icon: IconBrandTypescript,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.LOGIC_FUNCTION_READ,
        ...SETTINGS_ROLE_ITEM_ACTIONS.read,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.LOGIC_FUNCTION_RUN,
        ...SETTINGS_ROLE_ITEM_ACTIONS.run,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.LOGIC_FUNCTION_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.LOGIC_FUNCTION_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.LOGIC_FUNCTION_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'frontComponent',
    label: msg`Components`,
    Icon: IconPuzzle,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.FRONT_COMPONENT_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.FRONT_COMPONENT_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.FRONT_COMPONENT_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'webhook',
    label: msg`Webhooks`,
    Icon: IconWebhook,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.WEBHOOK_READ,
        ...SETTINGS_ROLE_ITEM_ACTIONS.read,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WEBHOOK_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WEBHOOK_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.WEBHOOK_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'view',
    label: msg`Views`,
    Icon: IconTable,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.VIEW_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.VIEW_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.VIEW_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'page',
    label: msg`Dashboards and pages`,
    Icon: IconLayoutDashboard,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.PAGE_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.PAGE_CREATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.create,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.PAGE_CREATE_PRIVATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.createPrivate,
      },
      {
        itemPermissionFlag: ItemPermissionFlag.PAGE_DELETE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.delete,
      },
    ],
  },
  {
    key: 'recordLayout',
    label: msg`Record pages`,
    Icon: IconAddressBook,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.RECORD_LAYOUT_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
    ],
  },
  {
    key: 'navigation',
    label: msg`Sidebar and command menu`,
    Icon: IconLayoutSidebar,
    actions: [
      {
        itemPermissionFlag: ItemPermissionFlag.NAVIGATION_UPDATE,
        ...SETTINGS_ROLE_ITEM_ACTIONS.update,
      },
    ],
  },
];
