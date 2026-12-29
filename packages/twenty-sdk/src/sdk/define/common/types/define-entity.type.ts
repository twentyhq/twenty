import { type ApplicationConfig } from '@/sdk/define/application/application-config';
import { type CommandMenuItemConfig } from '@/sdk/define/command-menu-items/command-menu-item-config';
import { type LooseEnumValues } from '@/sdk/define/common/types/loose-enum-values.type';
import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';
import { type WithoutRuleExpressions } from '@/sdk/define/conditional-availability/without-rule-expressions.type';
import { type FrontComponentConfig } from '@/sdk/define/front-component/front-component-config';
import { type IndexConfig } from '@/sdk/define/indexes/index-config';
import { type LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import { type ObjectConfig } from '@/sdk/define/objects/object-config';
import { type PageLayoutConfig } from '@/sdk/define/page-layouts/page-layout-config';
import { type PageLayoutTabConfig } from '@/sdk/define/page-layouts/page-layout-tab-config';
import { type PermissionFlagConfig } from '@/sdk/define/permission-flags/permission-flag-config';
import { type ViewConfig } from '@/sdk/define/views/view-config';
import { type PermissionsApprovalLogicFunctionConfig } from '@/sdk/define/logic-functions/permissions-approval-logic-function-config';
import { type PostInstallLogicFunctionConfig } from '@/sdk/define/logic-functions/post-install-logic-function-config';
import { type PreInstallLogicFunctionConfig } from '@/sdk/define/logic-functions/pre-install-logic-function-config';
import { type UninstallLogicFunctionConfig } from '@/sdk/define/logic-functions/uninstall-logic-function-config';
import { type RoleConfig } from '@/sdk/define/roles/role-config';
import { type SettingsMenuItemConfig } from '@/sdk/define/settings-menu-items/settings-menu-item-config';
import {
  type AgentManifest,
  type ConnectionProviderManifest,
  type FieldManifest,
  type InboxChannelManifest,
  type InstalledApplicationManifest,
  type McpServerManifest,
  type MessagingProviderManifest,
  type NavigationMenuItemManifest,
  type RelatedRecordPathManifest,
  type SkillManifest,
  type StandalonePageLayoutWidgetManifest,
  type StandaloneViewFieldManifest,
  type TriggerManifest,
  type WorkflowManifest,
} from 'twenty-shared/application';

export type ValidationResult<T> = {
  success: boolean;
  config: T;
  errors: string[];
  warnings?: string[];
};

export type DefinableEntity =
  | ApplicationConfig
  | ObjectConfig
  | FieldManifest
  | FrontComponentConfig
  | IndexConfig
  | LogicFunctionConfig
  | PostInstallLogicFunctionConfig
  | PreInstallLogicFunctionConfig
  | UninstallLogicFunctionConfig
  | PermissionsApprovalLogicFunctionConfig
  | AgentManifest
  | ConnectionProviderManifest
  | MessagingProviderManifest
  | McpServerManifest
  | RoleConfig
  | SkillManifest
  | ViewConfig
  | WithTextConditionalAvailability<StandaloneViewFieldManifest>
  | WithTextConditionalAvailability<NavigationMenuItemManifest>
  | InboxChannelManifest
  | InstalledApplicationManifest
  | RelatedRecordPathManifest
  | PageLayoutConfig
  | PageLayoutTabConfig
  | WithTextConditionalAvailability<StandalonePageLayoutWidgetManifest>
  | PermissionFlagConfig
  | CommandMenuItemConfig
  | SettingsMenuItemConfig
  | TriggerManifest
  | WorkflowManifest;

export type DefineEntity<T extends DefinableEntity = DefinableEntity> = (
  config: LooseEnumValues<T>,
) => ValidationResult<WithoutRuleExpressions<LooseEnumValues<T>>>;
