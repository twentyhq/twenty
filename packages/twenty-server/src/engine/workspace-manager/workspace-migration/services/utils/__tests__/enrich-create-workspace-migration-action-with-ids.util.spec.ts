import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { version as getUuidVersion } from 'uuid';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

type SpecMigrationAction =
  | UniversalCreateFieldAction
  | AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'>;

const buildCreateFieldAction = ({
  fieldUniversalIdentifier,
  relatedFieldUniversalIdentifier,
  junctionTargetFieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string;
  relatedFieldUniversalIdentifier?: string;
  junctionTargetFieldUniversalIdentifier?: string;
}): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntities: [
    getFlatFieldMetadataMock({
      universalIdentifier: fieldUniversalIdentifier,
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.RELATION,
      universalSettings: isDefined(junctionTargetFieldUniversalIdentifier)
        ? {
            relationType: RelationType.ONE_TO_MANY,
            junctionTargetFieldUniversalIdentifier,
          }
        : null,
    }),
    ...(isDefined(relatedFieldUniversalIdentifier)
      ? [
          getFlatFieldMetadataMock({
            universalIdentifier: relatedFieldUniversalIdentifier,
            objectMetadataId: 'object-metadata-id',
            type: FieldMetadataType.RELATION,
          }),
        ]
      : []),
  ],
});

const buildCreatePageLayoutTabAction = ({
  tabUniversalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  tabUniversalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}): AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'> => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntities: [
    buildUniversalFlatPageLayoutTab({
      universalIdentifier: tabUniversalIdentifier,
      pageLayoutUniversalIdentifier,
    }),
  ],
});

const buildWorkspaceMigration = (
  actions: SpecMigrationAction[],
): WorkspaceMigration => ({
  applicationUniversalIdentifier: 'app',
  actions,
});

describe('enrichCreateWorkspaceMigrationActionsWithIds', () => {
  it('should assign an id to a create field action that has none', () => {
    const action = buildCreateFieldAction({ fieldUniversalIdentifier: 'a' });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([action]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.createdEntityIdByUniversalIdentifier).toEqual({
      a: expect.any(String),
    });
  });

  it('should stamp a field id and a related field id consistently', () => {
    const action = buildCreateFieldAction({
      fieldUniversalIdentifier: 'source',
      relatedFieldUniversalIdentifier: 'target',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([action]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.createdEntityIdByUniversalIdentifier).toEqual({
      source: expect.any(String),
      target: expect.any(String),
    });
    expect(
      enrichedAction.createdEntityIdByUniversalIdentifier?.source,
    ).not.toBe(enrichedAction.createdEntityIdByUniversalIdentifier?.target);
  });

  it('should resolve a junction target field id to the same id the target action is created with', () => {
    const targetAction = buildCreateFieldAction({
      fieldUniversalIdentifier: 'target',
    });
    const junctionAction = buildCreateFieldAction({
      fieldUniversalIdentifier: 'junction',
      junctionTargetFieldUniversalIdentifier: 'target',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        junctionAction,
        targetAction,
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedJunctionAction, enrichedTargetAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedJunctionAction.fieldIdByUniversalIdentifier?.target).toBe(
      enrichedTargetAction.createdEntityIdByUniversalIdentifier?.target,
    );
  });

  it('should reuse the id already minted for a field by an earlier action', () => {
    const targetAction = buildCreateFieldAction({
      fieldUniversalIdentifier: 'target',
    });
    const junctionAction = buildCreateFieldAction({
      fieldUniversalIdentifier: 'junction',
      relatedFieldUniversalIdentifier: 'target',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        targetAction,
        junctionAction,
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedTargetAction, enrichedJunctionAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(
      enrichedJunctionAction.createdEntityIdByUniversalIdentifier?.target,
    ).toBe(enrichedTargetAction.createdEntityIdByUniversalIdentifier?.target);
  });

  it('should preserve the provided field id and generate a UUIDv7 for its missing relation target', () => {
    const action = buildCreateFieldAction({
      fieldUniversalIdentifier: 'source',
      relatedFieldUniversalIdentifier: 'target',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([action]),
      idByUniversalIdentifierByMetadataName: {
        fieldMetadata: { source: 'external-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    const fieldIds = enrichedAction.createdEntityIdByUniversalIdentifier;

    assertIsDefinedOrThrow(fieldIds);
    expect(fieldIds.source).toBe('external-id');
    expect(getUuidVersion(fieldIds.target)).toBe(7);
  });

  it('should mint an id for any create action so same-migration references can be preallocated', () => {
    const pageLayoutTabAction = buildCreatePageLayoutTabAction({
      tabUniversalIdentifier: 'tab',
      pageLayoutUniversalIdentifier: 'layout',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([pageLayoutTabAction]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedAction] =
      workspaceMigration.actions as AllUniversalWorkspaceMigrationAction<
        'create',
        'pageLayoutTab'
      >[];

    expect(enrichedAction.createdEntityIdByUniversalIdentifier).toEqual({
      tab: expect.any(String),
    });
  });

  it('should use the provided id over a generated one for any create action', () => {
    const pageLayoutTabAction = buildCreatePageLayoutTabAction({
      tabUniversalIdentifier: 'tab',
      pageLayoutUniversalIdentifier: 'layout',
    });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([pageLayoutTabAction]),
      idByUniversalIdentifierByMetadataName: {
        pageLayoutTab: { tab: 'external-tab-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as AllUniversalWorkspaceMigrationAction<
        'create',
        'pageLayoutTab'
      >[];

    expect(enrichedAction.createdEntityIdByUniversalIdentifier?.tab).toBe(
      'external-tab-id',
    );
  });
});
