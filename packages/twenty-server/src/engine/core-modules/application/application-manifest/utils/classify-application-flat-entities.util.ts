import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { buildFilterExcludingPrivateMetadata } from 'src/engine/core-modules/application/application-manifest/utils/build-filter-excluding-private-metadata.util';
import { compareByCodePoint } from 'src/engine/core-modules/application/application-manifest/utils/compare-by-code-point.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { isSystemSideEffectFlatEntity } from 'src/engine/metadata-modules/flat-entity/utils/is-system-side-effect-flat-entity.util';

type ApplicationFlatEntity = MetadataFlatEntity<AllMetadataName>;

type Classification = Pick<ApplicationExportCoverageEntry, 'status' | 'reason'>;

type ClassificationContext = {
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
  flatApplication: Pick<FlatApplication, 'id'>;
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: AllFlatEntityMaps;
};

const getFlatEntities = ({
  allFlatEntityMaps,
  metadataName,
}: {
  allFlatEntityMaps: AllFlatEntityMaps;
  metadataName: AllMetadataName;
}): ApplicationFlatEntity[] =>
  Object.values(
    allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
      .byUniversalIdentifier,
  ).filter(isDefined);

const isSoftDeleted = (flatEntity: ApplicationFlatEntity): boolean =>
  'deletedAt' in flatEntity && isDefined(flatEntity.deletedAt);

const isWorkflowTriggerCommandMenuItem = (
  flatEntity: ApplicationFlatEntity,
): boolean =>
  ('workflowVersionId' in flatEntity &&
    isDefined(flatEntity.workflowVersionId)) ||
  ('coreWorkflowVersionId' in flatEntity &&
    isDefined(flatEntity.coreWorkflowVersionId));

const classifyFlatEntity = ({
  metadataName,
  flatEntity,
}: {
  metadataName: AllMetadataName;
  flatEntity: ApplicationFlatEntity;
}): Classification => {
  if (isSystemSideEffectFlatEntity(flatEntity)) {
    return { status: ApplicationExportCoverageStatus.ENGINE_DERIVED };
  }

  if (isSoftDeleted(flatEntity)) {
    return {
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'soft-deleted',
    };
  }

  switch (metadataName) {
    case 'webhook':
      return {
        status: ApplicationExportCoverageStatus.EXCLUDED,
        reason: 'runtime configuration',
      };
    case 'role':
      return 'isEditable' in flatEntity && !flatEntity.isEditable
        ? {
            status: ApplicationExportCoverageStatus.EXCLUDED,
            reason: 'non-editable role',
          }
        : { status: ApplicationExportCoverageStatus.UNSUPPORTED };
    case 'searchFieldMetadata':
      return { status: ApplicationExportCoverageStatus.ENGINE_DERIVED };
    case 'rowLevelPermissionRule':
      return {
        status: ApplicationExportCoverageStatus.UNSUPPORTED,
        reason: 'row-level permission rule whose predicates are not exported',
      };
    case 'workflowVersion':
      return {
        status: ApplicationExportCoverageStatus.EXCLUDED,
        reason: 'workflow version, exported through its workflow',
      };
    case 'trigger':
      return ('workflowId' in flatEntity && isDefined(flatEntity.workflowId)) ||
        ('inboxThreadId' in flatEntity && isDefined(flatEntity.inboxThreadId))
        ? {
            status: ApplicationExportCoverageStatus.EXCLUDED,
            reason: 'trigger that belongs to a workflow or a conversation',
          }
        : { status: ApplicationExportCoverageStatus.UNSUPPORTED };
    case 'roleTarget':
      return ('userWorkspaceId' in flatEntity &&
        isDefined(flatEntity.userWorkspaceId)) ||
        ('apiKeyId' in flatEntity && isDefined(flatEntity.apiKeyId)) ||
        ('webhookId' in flatEntity && isDefined(flatEntity.webhookId)) ||
        ('workflowId' in flatEntity && isDefined(flatEntity.workflowId)) ||
        ('targetApplicationId' in flatEntity &&
          isDefined(flatEntity.targetApplicationId))
        ? {
            status: ApplicationExportCoverageStatus.EXCLUDED,
            reason:
              'member, API key, webhook, workflow or application role assignment',
          }
        : { status: ApplicationExportCoverageStatus.UNSUPPORTED };
    case 'commandMenuItem':
      if (isWorkflowTriggerCommandMenuItem(flatEntity)) {
        return {
          status: ApplicationExportCoverageStatus.EXCLUDED,
          reason: 'workflow trigger command',
        };
      }

      return 'frontComponentUniversalIdentifier' in flatEntity &&
        isDefined(flatEntity.frontComponentUniversalIdentifier)
        ? { status: ApplicationExportCoverageStatus.UNSUPPORTED }
        : {
            status: ApplicationExportCoverageStatus.EXCLUDED,
            reason: 'command without front component',
          };
    default:
      return { status: ApplicationExportCoverageStatus.UNSUPPORTED };
  }
};

const classifyContainedFlatEntity = ({
  metadataName,
  flatEntity,
}: {
  metadataName: AllMetadataName;
  flatEntity: ApplicationFlatEntity;
}): Classification | undefined => {
  const classification = classifyFlatEntity({ metadataName, flatEntity });

  if (
    classification.status === ApplicationExportCoverageStatus.ENGINE_DERIVED
  ) {
    return undefined;
  }

  return classification.status === ApplicationExportCoverageStatus.EXCLUDED
    ? classification
    : {
        status: ApplicationExportCoverageStatus.FOREIGN_OWNED,
        reason: `owned by application ${flatEntity.applicationUniversalIdentifier}`,
      };
};

type Container = { metadataName: AllMetadataName; foreignKey: string };

const CONTAINER_BY_METADATA_NAME: Partial<Record<AllMetadataName, Container>> =
  {
    validationRule: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataUniversalIdentifier',
    },
    index: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataUniversalIdentifier',
    },
    view: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataUniversalIdentifier',
    },
    pageLayout: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataUniversalIdentifier',
    },
    viewField: { metadataName: 'view', foreignKey: 'viewUniversalIdentifier' },
    viewFieldGroup: {
      metadataName: 'view',
      foreignKey: 'viewUniversalIdentifier',
    },
    viewFilter: { metadataName: 'view', foreignKey: 'viewUniversalIdentifier' },
    viewFilterGroup: {
      metadataName: 'view',
      foreignKey: 'viewUniversalIdentifier',
    },
    viewGroup: { metadataName: 'view', foreignKey: 'viewUniversalIdentifier' },
    viewSort: { metadataName: 'view', foreignKey: 'viewUniversalIdentifier' },
    pageLayoutTab: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutUniversalIdentifier',
    },
    pageLayoutWidget: {
      metadataName: 'pageLayoutTab',
      foreignKey: 'pageLayoutTabUniversalIdentifier',
    },
    roleTarget: { metadataName: 'role', foreignKey: 'roleUniversalIdentifier' },
    rolePermissionFlag: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
    roleApplication: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
    objectPermission: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
    fieldPermission: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
    rowLevelPermissionPredicate: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
    rowLevelPermissionPredicateGroup: {
      metadataName: 'role',
      foreignKey: 'roleUniversalIdentifier',
    },
  };

const scanContainedFlatEntities = ({
  metadataName,
  container,
  context: {
    flatApplication,
    applicationAllFlatEntityMaps,
    allFlatEntityMaps,
    privateUniversalIdentifiersByMetadataName,
  },
}: {
  metadataName: AllMetadataName;
  container: Container;
  context: ClassificationContext;
}): ApplicationExportCoverageEntry[] => {
  const shouldIncludeFlatEntity = buildFilterExcludingPrivateMetadata({
    metadataName,
    privateUniversalIdentifiersByMetadataName,
  });
  const containerByUniversalIdentifier =
    applicationAllFlatEntityMaps[
      getMetadataFlatEntityMapsKey(container.metadataName)
    ].byUniversalIdentifier;

  return getFlatEntities({ allFlatEntityMaps, metadataName }).flatMap(
    (flatEntity) => {
      const {
        [container.foreignKey]: containerUniversalIdentifier,
      }: Record<string, unknown> = flatEntity;

      if (
        flatEntity.applicationId === flatApplication.id ||
        isSystemSideEffectFlatEntity(flatEntity) ||
        isSoftDeleted(flatEntity) ||
        typeof containerUniversalIdentifier !== 'string' ||
        !isDefined(
          containerByUniversalIdentifier[containerUniversalIdentifier],
        ) ||
        shouldIncludeFlatEntity?.(flatEntity) === false
      ) {
        return [];
      }

      const classification = classifyContainedFlatEntity({
        metadataName,
        flatEntity,
      });

      return isDefined(classification)
        ? [
            {
              metadataName,
              universalIdentifier: flatEntity.universalIdentifier,
              ...classification,
            },
          ]
        : [];
    },
  );
};

const compareCoverageEntries = (
  left: ApplicationExportCoverageEntry,
  right: ApplicationExportCoverageEntry,
): number =>
  compareByCodePoint(left.metadataName, right.metadataName) ||
  compareByCodePoint(left.status, right.status) ||
  compareByCodePoint(left.universalIdentifier, right.universalIdentifier);

export const classifyApplicationFlatEntities = ({
  flatApplication,
  privateUniversalIdentifiersByMetadataName,
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  reconstructedCoverage,
}: ClassificationContext & {
  reconstructedCoverage: ApplicationExportCoverageEntry[];
}): ApplicationExportCoverageEntry[] => {
  const coveredKeys = new Set(
    reconstructedCoverage.map(
      ({ metadataName, universalIdentifier }) =>
        `${metadataName}:${universalIdentifier}`,
    ),
  );
  const coverage = [...reconstructedCoverage];

  for (const metadataName of Object.values(ALL_METADATA_NAME)) {
    for (const flatEntity of getFlatEntities({
      allFlatEntityMaps: applicationAllFlatEntityMaps,
      metadataName,
    })) {
      if (
        coveredKeys.has(`${metadataName}:${flatEntity.universalIdentifier}`)
      ) {
        continue;
      }

      coverage.push({
        metadataName,
        universalIdentifier: flatEntity.universalIdentifier,
        ...classifyFlatEntity({ metadataName, flatEntity }),
      });
    }
  }

  const context = {
    flatApplication,
    privateUniversalIdentifiersByMetadataName,
    applicationAllFlatEntityMaps,
    allFlatEntityMaps,
  };

  return [
    ...coverage,
    ...typedObjectEntries(CONTAINER_BY_METADATA_NAME).flatMap(
      ([metadataName, container]) =>
        isDefined(container)
          ? scanContainedFlatEntities({ metadataName, container, context })
          : [],
    ),
  ].sort(compareCoverageEntries);
};
