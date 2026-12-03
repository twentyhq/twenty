import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { expandBatchedCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/expand-batched-create-actions.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { buildPreallocatedIdByUniversalIdentifierFromActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/build-preallocated-id-by-universal-identifier-from-actions.util';

type SpecMigrationAction =
  | UniversalCreateFieldAction
  | UniversalCreatePageLayoutTabAction;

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
  flatEntity: getFlatFieldMetadataMock({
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
  relatedUniversalFlatFieldMetadata: isDefined(relatedFieldUniversalIdentifier)
    ? getFlatFieldMetadataMock({
        universalIdentifier: relatedFieldUniversalIdentifier,
        objectMetadataId: 'object-metadata-id',
        type: FieldMetadataType.RELATION,
      })
    : undefined,
});

const buildCreatePageLayoutTabAction = ({
  tabUniversalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  tabUniversalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntity: buildUniversalFlatPageLayoutTab({
    universalIdentifier: tabUniversalIdentifier,
    pageLayoutUniversalIdentifier,
  }),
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

    expect(enrichedAction.id).toEqual(expect.any(String));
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

    expect(enrichedAction.id).toEqual(expect.any(String));
    expect(enrichedAction.relatedFieldId).toEqual(expect.any(String));
    expect(enrichedAction.id).not.toBe(enrichedAction.relatedFieldId);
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
      enrichedTargetAction.id,
    );
  });

  it('should set relatedFieldId to the id already minted for the target by an earlier action', () => {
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

    expect(enrichedJunctionAction.relatedFieldId).toBe(enrichedTargetAction.id);
  });

  it('should use the provided external id over a generated one', () => {
    const action = buildCreateFieldAction({ fieldUniversalIdentifier: 'a' });

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([action]),
      idByUniversalIdentifierByMetadataName: {
        fieldMetadata: { a: 'external-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.id).toBe('external-id');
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
      workspaceMigration.actions as UniversalCreatePageLayoutTabAction[];

    expect(enrichedAction.id).toEqual(expect.any(String));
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
      workspaceMigration.actions as UniversalCreatePageLayoutTabAction[];

    expect(enrichedAction.id).toBe('external-tab-id');
  });

  it('should give every entity folded into a create action an id that expansion and preallocation keep', () => {
    const foldedPageLayoutTabAction: UniversalCreatePageLayoutTabAction = {
      ...buildCreatePageLayoutTabAction({
        tabUniversalIdentifier: 'tab-1',
        pageLayoutUniversalIdentifier: 'layout',
      }),
      additionalUniversalFlatEntities: ['tab-2', 'tab-3', 'tab-4'].map(
        (universalIdentifier) =>
          buildUniversalFlatPageLayoutTab({
            universalIdentifier,
            pageLayoutUniversalIdentifier: 'layout',
          }),
      ),
      additionalIdByUniversalIdentifier: {
        'tab-2': 'existing-tab-2-id',
        'tab-3': 'existing-tab-3-id',
      },
    };

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([foldedPageLayoutTabAction]),
      idByUniversalIdentifierByMetadataName: {
        pageLayoutTab: { 'tab-3': 'external-tab-3-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreatePageLayoutTabAction[];
    const tab4Id = enrichedAction.additionalIdByUniversalIdentifier?.['tab-4'];

    expect(enrichedAction.additionalIdByUniversalIdentifier).toEqual({
      'tab-2': 'existing-tab-2-id',
      'tab-3': 'external-tab-3-id',
      'tab-4': expect.any(String),
    });

    expect(
      expandBatchedCreateActions(workspaceMigration.actions).map((action) =>
        action.type === 'create'
          ? [action.flatEntity.universalIdentifier, action.id]
          : undefined,
      ),
    ).toEqual([
      ['tab-1', enrichedAction.id],
      ['tab-2', 'existing-tab-2-id'],
      ['tab-3', 'external-tab-3-id'],
      ['tab-4', tab4Id],
    ]);

    expect(
      buildPreallocatedIdByUniversalIdentifierFromActions(
        workspaceMigration.actions,
      ).pageLayoutTab,
    ).toEqual({
      'tab-1': enrichedAction.id,
      'tab-2': 'existing-tab-2-id',
      'tab-3': 'external-tab-3-id',
      'tab-4': tab4Id,
    });
  });
});
