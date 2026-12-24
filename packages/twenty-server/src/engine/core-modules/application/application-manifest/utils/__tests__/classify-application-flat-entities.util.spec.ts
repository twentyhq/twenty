import {
  CommandMenuItemAvailabilityType,
  FieldMetadataType,
} from 'twenty-shared/types';

import {
  buildAllFlatEntityMaps,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  ROLE_TARGET,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/application-manifest-flat-entities.test-util';
import { classifyApplicationFlatEntities } from 'src/engine/core-modules/application/application-manifest/utils/classify-application-flat-entities.util';
import { getPrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/utils/get-private-universal-identifiers-by-metadata-name.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';

const APP_ID = 'application-id';
const APP_UID = '11111111-1111-4111-8111-111111111111';
const CUSTOM_APP_ID = 'custom-application-id';
const CUSTOM_APP_UID = '99999999-9999-4999-8999-999999999999';
const PET_UID = '22222222-2222-4222-8222-222222222222';
const AGE_FIELD_UID = '33333333-3333-4333-8333-333333333333';
const CUSTOM_FIELD_UID = '44444444-4444-4444-8444-444444444444';
const ROLE_TARGET_UID = '55555555-5555-4555-8555-555555555555';
const ROLE_UID = '66666666-6666-4666-8666-666666666666';
const FOREIGN_ROLE_TARGET_UID = '77777777-7777-4777-8777-777777777777';
const NON_EDITABLE_ROLE_UID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const COMPANY_UID = '88888888-8888-4888-8888-888888888888';
const COMPANY_PET_FIELD_UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NOW = '2026-09-03T10:00:00.000Z';

const flatApplication = {
  id: APP_ID,
  universalIdentifier: APP_UID,
} as FlatApplication;

const petObject = getFlatObjectMetadataMock({
  universalIdentifier: PET_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
});

const ageField = getFlatFieldMetadataMock({
  universalIdentifier: AGE_FIELD_UID,
  objectMetadataId: petObject.id,
  objectMetadataUniversalIdentifier: PET_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
  type: FieldMetadataType.NUMBER,
  isSystemSideEffect: true,
});

const customField = getFlatFieldMetadataMock({
  universalIdentifier: CUSTOM_FIELD_UID,
  objectMetadataId: petObject.id,
  objectMetadataUniversalIdentifier: PET_UID,
  applicationId: CUSTOM_APP_ID,
  applicationUniversalIdentifier: CUSTOM_APP_UID,
  type: FieldMetadataType.TEXT,
});

const companyPetField = getFlatFieldMetadataMock({
  universalIdentifier: COMPANY_PET_FIELD_UID,
  objectMetadataId: 'company-id',
  objectMetadataUniversalIdentifier: COMPANY_UID,
  applicationId: CUSTOM_APP_ID,
  applicationUniversalIdentifier: CUSTOM_APP_UID,
  type: FieldMetadataType.RELATION,
  relationTargetObjectMetadataUniversalIdentifier: PET_UID,
});

const applicationRole = {
  id: 'role-id',
  universalIdentifier: ROLE_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
  workspaceId: 'workspace-id',
  label: 'Ticketing agent',
  createdAt: NOW,
  updatedAt: NOW,
} as FlatRole;

const buildMemberRoleTarget = ({
  universalIdentifier,
  applicationId,
  applicationUniversalIdentifier,
}: {
  universalIdentifier: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
}): FlatRoleTarget =>
  ({
    id: `role-target-${universalIdentifier}`,
    universalIdentifier,
    applicationId,
    applicationUniversalIdentifier,
    workspaceId: 'workspace-id',
    roleId: applicationRole.id,
    roleUniversalIdentifier: ROLE_UID,
    userWorkspaceId: 'user-workspace-id',
    agentId: null,
    agentUniversalIdentifier: null,
    apiKeyId: null,
    createdAt: NOW,
    updatedAt: NOW,
  }) as FlatRoleTarget;

const ownMemberRoleTarget = buildMemberRoleTarget({
  universalIdentifier: ROLE_TARGET_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
});

const foreignMemberRoleTarget = buildMemberRoleTarget({
  universalIdentifier: FOREIGN_ROLE_TARGET_UID,
  applicationId: CUSTOM_APP_ID,
  applicationUniversalIdentifier: CUSTOM_APP_UID,
});

const buildMaps = ({
  objects,
  fields,
  roles,
  ...relatedEntities
}: {
  objects: FlatObjectMetadata[];
  fields: FlatFieldMetadata[];
  roles: FlatRole[];
} & Parameters<typeof buildAllFlatEntityMaps>[0]): AllFlatEntityMaps => {
  const maps = buildAllFlatEntityMaps(relatedEntities);

  for (const flatEntity of objects) {
    maps.flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity,
      flatEntityMaps: maps.flatObjectMetadataMaps,
    });
  }
  for (const flatEntity of fields) {
    maps.flatFieldMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity,
      flatEntityMaps: maps.flatFieldMetadataMaps,
    });
  }
  for (const flatEntity of roles) {
    maps.flatRoleMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity,
      flatEntityMaps: maps.flatRoleMaps,
    });
  }

  return maps;
};

describe('classifyApplicationFlatEntities', () => {
  const foreignOwnership = {
    applicationId: CUSTOM_APP_ID,
    applicationUniversalIdentifier: CUSTOM_APP_UID,
  };
  const privateAgentRoleTarget = {
    ...ROLE_TARGET,
    ...foreignOwnership,
    roleId: applicationRole.id,
    roleUniversalIdentifier: ROLE_UID,
    agentId: PRIVATE_AGENT.id,
    agentUniversalIdentifier: PRIVATE_AGENT.universalIdentifier,
  };
  const allFlatEntityMaps = buildMaps({
    objects: [petObject],
    fields: [ageField, customField, companyPetField],
    roles: [applicationRole],
    roleTargets: [
      ownMemberRoleTarget,
      foreignMemberRoleTarget,
      privateAgentRoleTarget,
    ],
    agents: [{ ...PRIVATE_AGENT, ...foreignOwnership }],
    views: [
      {
        ...PRIVATE_VIEW,
        ...foreignOwnership,
        objectMetadataId: petObject.id,
        objectMetadataUniversalIdentifier: PET_UID,
      },
    ],
  });
  const coverage = classifyApplicationFlatEntities({
    flatApplication,
    allFlatEntityMaps,
    privateUniversalIdentifiersByMetadataName:
      getPrivateUniversalIdentifiersByMetadataName(allFlatEntityMaps),
    applicationAllFlatEntityMaps: buildMaps({
      objects: [petObject],
      fields: [ageField],
      roles: [applicationRole],
      roleTargets: [ownMemberRoleTarget],
    }),
    reconstructedCoverage: [
      {
        metadataName: 'objectMetadata',
        universalIdentifier: PET_UID,
        status: ApplicationExportCoverageStatus.EXPORTED,
      },
    ],
  });
  const entryOf = (universalIdentifier: string) =>
    coverage.find((entry) => entry.universalIdentifier === universalIdentifier);

  it('should keep the reconstruction verdict for rows it already covers', () => {
    expect(entryOf(PET_UID)).toMatchObject({
      metadataName: 'objectMetadata',
      status: ApplicationExportCoverageStatus.EXPORTED,
    });
  });

  it('should classify an engine-derived row before anything else', () => {
    expect(entryOf(AGE_FIELD_UID)?.status).toBe(
      ApplicationExportCoverageStatus.ENGINE_DERIVED,
    );
  });

  it('should exclude a non-editable role', () => {
    const nonEditableRole = {
      ...applicationRole,
      id: 'non-editable-role-id',
      universalIdentifier: NON_EDITABLE_ROLE_UID,
      isEditable: false,
    } as FlatRole;
    const maps = buildMaps({
      objects: [],
      fields: [],
      roles: [nonEditableRole],
      roleTargets: [],
    });

    expect(
      classifyApplicationFlatEntities({
        flatApplication,
        allFlatEntityMaps: maps,
        privateUniversalIdentifiersByMetadataName:
          getPrivateUniversalIdentifiersByMetadataName(maps),
        applicationAllFlatEntityMaps: maps,
        reconstructedCoverage: [],
      }).find(
        ({ universalIdentifier }) =>
          universalIdentifier === NON_EDITABLE_ROLE_UID,
      ),
    ).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'non-editable role',
    });
  });

  it('should exclude a member role assignment as runtime state', () => {
    expect(entryOf(ROLE_TARGET_UID)).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason:
        'member, API key, webhook, workflow or application role assignment',
    });
  });

  it('should report a field another application added to an exported object as foreign-owned', () => {
    expect(entryOf(CUSTOM_FIELD_UID)).toMatchObject({
      metadataName: 'fieldMetadata',
      status: ApplicationExportCoverageStatus.FOREIGN_OWNED,
      reason: `owned by application ${CUSTOM_APP_UID}`,
    });
  });

  it('should exclude a member assignment another application holds on an exported role instead of reporting it foreign-owned', () => {
    expect(entryOf(FOREIGN_ROLE_TARGET_UID)).toMatchObject({
      metadataName: 'roleTarget',
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason:
        'member, API key, webhook, workflow or application role assignment',
    });
  });

  it('omits foreign private views and private agent assignments on exported objects and roles', () => {
    expect(entryOf(PRIVATE_VIEW.universalIdentifier)).toBeUndefined();
    expect(entryOf(privateAgentRoleTarget.universalIdentifier)).toBeUndefined();
  });

  it('should ignore a foreign field that only references an exported object as a relation target', () => {
    expect(entryOf(COMPANY_PET_FIELD_UID)).toBeUndefined();
  });

  it('should return the entries sorted by kind, status and identifier', () => {
    const keys = coverage.map(
      ({ metadataName, status, universalIdentifier }) =>
        `${metadataName}:${status}:${universalIdentifier}`,
    );

    expect(keys).toEqual([...keys].sort());
  });
});

const COMMAND_MENU_ITEM_UID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const buildWorkflowCommandMenuItem = ({
  workflowVersionId,
  coreWorkflowVersionId,
}: {
  workflowVersionId: string | null;
  coreWorkflowVersionId: string | null;
}): FlatCommandMenuItem => ({
  id: 'command-menu-item-id',
  universalIdentifier: COMMAND_MENU_ITEM_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
  workspaceId: 'workspace-id',
  workflowVersionId,
  coreWorkflowVersionId,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  engineComponentKey: EngineComponentKey.TRIGGER_WORKFLOW_VERSION,
  label: 'Run workflow',
  icon: null,
  shortLabel: null,
  position: 0,
  isPinned: false,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  payload: null,
  hotKeys: null,
  conditionalAvailabilityExpression: null,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  availabilityNativePageKey: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  isActive: true,
  overrides: null,
  universalOverrides: null,
  isSystemSideEffect: false,
  createdAt: NOW,
  updatedAt: NOW,
});

const classifyCommandMenuItem = (flatCommandMenuItem: FlatCommandMenuItem) => {
  const maps = createEmptyAllFlatEntityMaps();

  maps.flatCommandMenuItemMaps = addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: flatCommandMenuItem,
    flatEntityMaps: maps.flatCommandMenuItemMaps,
  });

  return classifyApplicationFlatEntities({
    flatApplication,
    allFlatEntityMaps: maps,
    privateUniversalIdentifiersByMetadataName:
      getPrivateUniversalIdentifiersByMetadataName(maps),
    applicationAllFlatEntityMaps: maps,
    reconstructedCoverage: [],
  }).find((entry) => entry.universalIdentifier === COMMAND_MENU_ITEM_UID);
};

describe('classifyApplicationFlatEntities workflow commands', () => {
  it('should exclude a workflow command that carries both pointers', () => {
    expect(
      classifyCommandMenuItem(
        buildWorkflowCommandMenuItem({
          workflowVersionId: 'a-workflow-version-id',
          coreWorkflowVersionId: 'a-core-workflow-version-id',
        }),
      ),
    ).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'workflow trigger command',
    });
  });

  it('should exclude a workflow command that only carries its core pointer', () => {
    expect(
      classifyCommandMenuItem(
        buildWorkflowCommandMenuItem({
          workflowVersionId: null,
          coreWorkflowVersionId: 'a-core-workflow-version-id',
        }),
      ),
    ).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'workflow trigger command',
    });
  });

  it('should not treat a command without any workflow pointer as workflow-generated', () => {
    expect(
      classifyCommandMenuItem(
        buildWorkflowCommandMenuItem({
          workflowVersionId: null,
          coreWorkflowVersionId: null,
        }),
      ),
    ).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'command without front component',
    });
  });
});

describe('classifyApplicationFlatEntities workflow versions', () => {
  it('should exclude a version published from the workflow builder, which its workflow exports', () => {
    const workflowVersionUniversalIdentifier =
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const maps = createEmptyAllFlatEntityMaps();

    maps.flatWorkflowVersionMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: {
        id: 'workflow-version-id',
        universalIdentifier: workflowVersionUniversalIdentifier,
        applicationId: APP_ID,
        applicationUniversalIdentifier: APP_UID,
        isSystemSideEffect: false,
      } as FlatWorkflowVersion,
      flatEntityMaps: maps.flatWorkflowVersionMaps,
    });

    expect(
      classifyApplicationFlatEntities({
        flatApplication,
        allFlatEntityMaps: maps,
        privateUniversalIdentifiersByMetadataName:
          getPrivateUniversalIdentifiersByMetadataName(maps),
        applicationAllFlatEntityMaps: maps,
        reconstructedCoverage: [],
      }).find(
        (entry) =>
          entry.universalIdentifier === workflowVersionUniversalIdentifier,
      ),
    ).toMatchObject({
      status: ApplicationExportCoverageStatus.EXCLUDED,
      reason: 'workflow version, exported through its workflow',
    });
  });
});
