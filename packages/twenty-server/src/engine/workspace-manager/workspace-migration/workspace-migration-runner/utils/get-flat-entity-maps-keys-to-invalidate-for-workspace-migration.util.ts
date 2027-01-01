import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names.util';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

type ManyToOneRelation = {
  metadataName: AllMetadataName;
  foreignKey: string;
  universalForeignKey: string | null;
};

const EXTRA_AFFECTED_METADATA_NAMES: Partial<
  Record<AllMetadataName, AllMetadataName[]>
> = {
  index: ['objectMetadata', 'fieldMetadata'],
  // A field's options are derived from its option rows
  fieldMetadataOption: ['fieldMetadata'],
};

const EXTRA_DELETE_AFFECTED_METADATA_NAMES: Partial<
  Record<AllMetadataName, AllMetadataName[]>
> = {
  // Database cascades also invalidate bindings and filters when their parents or sources disappear.
  fieldMetadata: [
    'pageLayoutFilterBinding',
    'pageLayoutFilter',
    'pageLayout',
    'rolePermissionFlag',
  ],
  objectMetadata: [
    'pageLayoutFilterBinding',
    'pageLayoutFilter',
    'pageLayout',
    'rolePermissionFlag',
  ],
  view: ['rolePermissionFlag'],
  pageLayout: ['pageLayoutFilterBinding', 'rolePermissionFlag'],
  pageLayoutFilter: ['pageLayoutFilterBinding'],
  pageLayoutTab: ['pageLayoutFilterBinding'],
  pageLayoutWidget: ['pageLayoutFilterBinding'],
  // Fields aggregate row-level permission predicates that these deletes cascade.
  role: ['fieldMetadata'],
  rowLevelPermissionPredicateGroup: ['fieldMetadata'],
  rowLevelPermissionRule: ['fieldMetadata'],
  workflow: ['workflowVersion', 'trigger', 'rolePermissionFlag'],
  // Triggers have no inverse relation on their target, whose delete cascades to them
  agent: ['trigger', 'rolePermissionFlag'],
  agentChatChannel: ['rolePermissionFlag'],
  logicFunction: ['trigger'],
};

const getUpdateAffectedMetadataNames = ({
  metadataName,
  changedProperties,
}: {
  metadataName: AllMetadataName;
  changedProperties: Set<string>;
}): AllMetadataName[] => {
  const manyToOneRelations = ALL_MANY_TO_ONE_METADATA_RELATIONS[
    metadataName
  ] as Record<string, ManyToOneRelation | null>;

  return Object.values(manyToOneRelations)
    .filter(
      (relation): relation is ManyToOneRelation =>
        isDefined(relation) &&
        (changedProperties.has(relation.foreignKey) ||
          (isDefined(relation.universalForeignKey) &&
            changedProperties.has(relation.universalForeignKey))),
    )
    .map((relation) => relation.metadataName);
};

export const getFlatEntityMapsKeysToInvalidateForWorkspaceMigration = (
  actions: AllUniversalWorkspaceMigrationAction[],
): (keyof AllFlatEntityMaps)[] => {
  const metadataNamesToInvalidate = new Set<AllMetadataName>();

  for (const action of actions) {
    metadataNamesToInvalidate.add(action.metadataName);

    const affectedMetadataNames = [
      ...(action.type === 'update'
        ? getUpdateAffectedMetadataNames({
            metadataName: action.metadataName,
            changedProperties: new Set(Object.keys(action.update)),
          })
        : getMetadataRelatedMetadataNames(action.metadataName)),
      ...(EXTRA_AFFECTED_METADATA_NAMES[action.metadataName] ?? []),
      ...(action.type === 'delete'
        ? (EXTRA_DELETE_AFFECTED_METADATA_NAMES[action.metadataName] ?? [])
        : []),
    ];

    for (const metadataName of affectedMetadataNames) {
      metadataNamesToInvalidate.add(metadataName);
    }
  }

  return [...metadataNamesToInvalidate].map(getMetadataFlatEntityMapsKey);
};
