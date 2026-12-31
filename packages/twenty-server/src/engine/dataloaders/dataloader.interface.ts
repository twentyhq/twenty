import type DataLoader from 'dataloader';
import { type ApplicationBilling } from 'twenty-shared/application';

import { type FieldMetadataConnectionLoaderPayload } from 'src/engine/dataloaders/factories/field-metadata-connection-loader.factory';
import { type IndexMetadataConnectionLoaderPayload } from 'src/engine/dataloaders/factories/index-metadata-connection-loader.factory';
import {
  type AgentCallerPermissionsLoaderPayload,
  type AgentsByRoleIdLoaderPayload,
  type FlatEntitiesByApplicationIdLoaderPayload,
  type ApiKeysByRoleIdLoaderPayload,
  type ApplicationRegistrationBillingLoaderPayload,
  type ApplicationRegistrationConfigurationIssuesLoaderPayload,
  type ApplicationRegistrationInstallCountLoaderPayload,
  type ApplicationTranslationCatalogLoaderPayload,
  type FieldMetadataLoaderPayload,
  type IndexFieldMetadataLoaderPayload,
  type IndexMetadataLoaderPayload,
  type SearchFieldMetadataLoaderPayload,
  type MorphRelationLoaderPayload,
  type ApplicationAuthorIdentifiersLoaderPayload,
  type ObjectMetadataLoaderPayload,
  type RelationLoaderPayload,
  type RowLevelPermissionsByRoleIdLoaderPayload,
  type ViewCallerPermissionsLoaderPayload,
  type ViewFieldGroupsByViewIdLoaderPayload,
  type ViewFieldsByViewFieldGroupIdLoaderPayload,
  type ViewFieldsByViewIdLoaderPayload,
  type ViewFilterGroupsByViewIdLoaderPayload,
  type ViewFiltersByViewIdLoaderPayload,
  type ViewGroupsByViewIdLoaderPayload,
  type ViewSortsByViewIdLoaderPayload,
  type WorkspaceMembersByRoleIdLoaderPayload,
} from 'src/engine/dataloaders/dataloader.service';
import { type ApplicationRegistrationConfigurationIssue } from 'src/engine/core-modules/application/application-registration/enums/application-registration-configuration-issue.enum';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type CommandMenuItemDTO } from 'src/engine/metadata-modules/command-menu-item/dtos/command-menu-item.dto';
import { type FlatApplicationVariable } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable.type';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { type LogicFunctionDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function.dto';
import { type SettingsMenuItemDTO } from 'src/engine/metadata-modules/settings-menu-item/dtos/settings-menu-item.dto';
import { type AgentCallerPermissionsDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent-caller-permissions.dto';
import { type ViewCallerPermissionsDTO } from 'src/engine/metadata-modules/view/dtos/view-caller-permissions.dto';
import { type AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';
import { type ApplicationAuthorIdentifiers } from 'src/engine/metadata-modules/application-translation-catalog/types/application-author-identifiers.type';
import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import { type RelationDTO } from 'src/engine/metadata-modules/field-metadata/dtos/relation.dto';
import { type IndexFieldMetadataDTO } from 'src/engine/metadata-modules/index-metadata/dtos/index-field-metadata.dto';
import { type IndexMetadataDTO } from 'src/engine/metadata-modules/index-metadata/dtos/index-metadata.dto';
import { type ObjectMetadataDTO } from 'src/engine/metadata-modules/object-metadata/dtos/object-metadata.dto';
import {
  type ApiKeyForRoleDTO,
  type RoleDTO,
} from 'src/engine/metadata-modules/role/dtos/role.dto';
import { type SearchFieldMetadataDTO } from 'src/engine/metadata-modules/search-field-metadata/dtos/search-field-metadata.dto';
import { type CursorConnection } from 'src/engine/metadata-modules/pagination/dtos/cursor-connection-type.factory';
import { type ViewFieldGroupDTO } from 'src/engine/metadata-modules/view-field-group/dtos/view-field-group.dto';
import { type ViewFieldDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field.dto';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { type ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { type ViewGroupDTO } from 'src/engine/metadata-modules/view-group/dtos/view-group.dto';
import { type ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';

export interface IDataloaders {
  agentCallerPermissionsLoader: DataLoader<
    AgentCallerPermissionsLoaderPayload,
    AgentCallerPermissionsDTO
  >;

  relationLoader: DataLoader<RelationLoaderPayload, RelationDTO | null>;

  morphRelationLoader: DataLoader<
    MorphRelationLoaderPayload,
    RelationDTO[] | null
  >;

  fieldMetadataLoader: DataLoader<
    FieldMetadataLoaderPayload,
    FieldMetadataDTO[]
  >;

  fieldMetadataConnectionLoader: DataLoader<
    FieldMetadataConnectionLoaderPayload,
    CursorConnection<FieldMetadataDTO>
  >;

  indexMetadataLoader: DataLoader<
    IndexMetadataLoaderPayload,
    IndexMetadataDTO[]
  >;

  indexMetadataConnectionLoader: DataLoader<
    IndexMetadataConnectionLoaderPayload,
    CursorConnection<IndexMetadataDTO>
  >;

  indexFieldMetadataLoader: DataLoader<
    IndexFieldMetadataLoaderPayload,
    IndexFieldMetadataDTO[]
  >;

  searchFieldMetadataLoader: DataLoader<
    SearchFieldMetadataLoaderPayload,
    SearchFieldMetadataDTO[]
  >;

  objectMetadataLoader: DataLoader<
    ObjectMetadataLoaderPayload,
    ObjectMetadataDTO | null
  >;

  viewFieldGroupsByViewIdLoader: DataLoader<
    ViewFieldGroupsByViewIdLoaderPayload,
    ViewFieldGroupDTO[]
  >;

  viewFieldsByViewFieldGroupIdLoader: DataLoader<
    ViewFieldsByViewFieldGroupIdLoaderPayload,
    ViewFieldDTO[]
  >;

  viewFieldsByViewIdLoader: DataLoader<
    ViewFieldsByViewIdLoaderPayload,
    ViewFieldDTO[]
  >;

  viewFiltersByViewIdLoader: DataLoader<
    ViewFiltersByViewIdLoaderPayload,
    ViewFilterDTO[]
  >;

  viewCallerPermissionsLoader: DataLoader<
    ViewCallerPermissionsLoaderPayload,
    ViewCallerPermissionsDTO
  >;

  viewSortsByViewIdLoader: DataLoader<
    ViewSortsByViewIdLoaderPayload,
    ViewSortDTO[]
  >;

  viewGroupsByViewIdLoader: DataLoader<
    ViewGroupsByViewIdLoaderPayload,
    ViewGroupDTO[]
  >;

  viewFilterGroupsByViewIdLoader: DataLoader<
    ViewFilterGroupsByViewIdLoaderPayload,
    ViewFilterGroupDTO[]
  >;

  agentsByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    AgentDTO[]
  >;

  frontComponentsByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    FrontComponentDTO[]
  >;

  commandMenuItemsByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    CommandMenuItemDTO[]
  >;

  settingsMenuItemsByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    SettingsMenuItemDTO[]
  >;

  logicFunctionsByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    LogicFunctionDTO[]
  >;

  objectMetadataByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    ObjectMetadataDTO[]
  >;

  applicationVariablesByApplicationIdLoader: DataLoader<
    FlatEntitiesByApplicationIdLoaderPayload,
    FlatApplicationVariable[]
  >;

  applicationRegistrationConfigurationIssuesLoader: DataLoader<
    ApplicationRegistrationConfigurationIssuesLoaderPayload,
    ApplicationRegistrationConfigurationIssue[]
  >;

  applicationRegistrationInstallCountLoader: DataLoader<
    ApplicationRegistrationInstallCountLoaderPayload,
    number
  >;

  applicationRegistrationBillingLoader: DataLoader<
    ApplicationRegistrationBillingLoaderPayload,
    ApplicationBilling | null
  >;

  applicationRegistrationInstalledBillingOperationNamesLoader: DataLoader<
    ApplicationRegistrationBillingLoaderPayload,
    string[]
  >;

  applicationAuthorIdentifiersLoader: DataLoader<
    ApplicationAuthorIdentifiersLoaderPayload,
    ApplicationAuthorIdentifiers
  >;

  applicationTranslationCatalogLoader: DataLoader<
    ApplicationTranslationCatalogLoaderPayload,
    Record<string, string> | undefined
  >;

  workspaceMembersByRoleIdLoader: DataLoader<
    WorkspaceMembersByRoleIdLoaderPayload,
    FlatWorkspaceMember[]
  >;

  agentsByRoleIdLoader: DataLoader<AgentsByRoleIdLoaderPayload, AgentDTO[]>;

  apiKeysByRoleIdLoader: DataLoader<
    ApiKeysByRoleIdLoaderPayload,
    ApiKeyForRoleDTO[]
  >;

  rowLevelPermissionsByRoleIdLoader: DataLoader<
    RowLevelPermissionsByRoleIdLoaderPayload,
    Required<
      Pick<
        RoleDTO,
        | 'rowLevelPermissionPredicates'
        | 'rowLevelPermissionPredicateGroups'
        | 'rowLevelPermissionRules'
      >
    >
  >;
}
