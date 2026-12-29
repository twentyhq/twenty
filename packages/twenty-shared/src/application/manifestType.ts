import { type SourceFileManifest } from './sourceFileManifestType';
import { type WorkflowManifest } from './workflowManifestType';
import { type AppLocale } from '@/translations';

import { type AgentManifest } from './agentManifestType';
import { type ApplicationManifest } from './applicationType';
import { type AssetManifest } from './assetManifestType';
import { type ConnectionProviderManifest } from './connectionProviderManifestType';
import { type EventManifest } from './eventManifestType';
import { type FieldManifest } from './fieldManifestType';
import {
  type CommandMenuItemManifest,
  type FrontComponentManifest,
} from './frontComponentManifestType';
import { type InboxChannelManifest } from './inboxChannelManifestType';
import { type InstalledApplicationManifest } from './installedApplicationManifestType';
import { type IndexManifest } from './indexManifestType';
import { type LogicFunctionManifest } from './logicFunctionManifestType';
import { type McpServerManifest } from './mcpServerManifestType';
import { type MessagingProviderManifest } from './messagingProviderManifestType';
import { type NavigationMenuItemManifest } from './navigationMenuItemManifestType';
import { type ObjectManifest } from './objectManifestType';
import {
  type PageLayoutManifest,
  type PageLayoutTabManifest,
  type StandalonePageLayoutWidgetManifest,
} from './pageLayoutManifestType';
import { type PermissionFlagManifest } from './permissionFlagManifestType';
import { type RelatedRecordPathManifest } from './relatedRecordPathManifestType';
import { type LegacyCompliantRoleManifest } from './roleManifestType';
import { type SettingsMenuItemManifest } from './settingsMenuItemManifestType';
import { type SkillManifest } from './skillManifestType';
import { type TimelineActivityTypeManifest } from './timelineActivityTypeManifestType';
import { type TriggerManifest } from './triggerManifestType';
import { type ValidationRuleManifest } from './validationRuleManifestType';
import {
  type StandaloneViewFieldManifest,
  type ViewManifest,
} from './viewManifestType';

export type TranslationsManifest = Partial<
  Record<AppLocale, Record<string, string>>
>;

export type Manifest = {
  workflows?: WorkflowManifest[];
  application: ApplicationManifest;
  objects: ObjectManifest[];
  fields: FieldManifest[];
  indexes?: IndexManifest[];
  logicFunctions: LogicFunctionManifest[];
  frontComponents: FrontComponentManifest[];
  permissionFlags: PermissionFlagManifest[];
  roles: LegacyCompliantRoleManifest[];
  skills: SkillManifest[];
  agents: AgentManifest[];
  events?: EventManifest[];
  connectionProviders?: ConnectionProviderManifest[];
  messagingProviders?: MessagingProviderManifest[];
  mcpServers?: McpServerManifest[];
  publicAssets: AssetManifest[];
  sourceFiles?: SourceFileManifest[];
  views: ViewManifest[];
  viewFields: StandaloneViewFieldManifest[];
  navigationMenuItems: NavigationMenuItemManifest[];
  pageLayouts: PageLayoutManifest[];
  pageLayoutTabs: PageLayoutTabManifest[];
  pageLayoutWidgets: StandalonePageLayoutWidgetManifest[];
  commandMenuItems: CommandMenuItemManifest[];
  timelineActivityTypes: TimelineActivityTypeManifest[];
  settingsMenuItems: SettingsMenuItemManifest[];
  validationRules?: ValidationRuleManifest[];
  triggers?: TriggerManifest[];
  relatedRecordPaths?: RelatedRecordPathManifest[];
  inboxChannels?: InboxChannelManifest[];
  installedApplications?: InstalledApplicationManifest[];
  translations?: TranslationsManifest;
};
