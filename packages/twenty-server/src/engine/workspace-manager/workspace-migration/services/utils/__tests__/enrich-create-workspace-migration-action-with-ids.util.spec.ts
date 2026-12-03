import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { expandFoldedCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/expand-folded-create-actions.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { buildPreallocatedIdByUniversalIdentifierFromActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/build-preallocated-id-by-universal-identifier-from-actions.util';

type SpecMigrationAction =
  | UniversalCreateFieldAction
  | UniversalCreatePageLayoutTabAction;

const buildUniversalFlatFieldMetadata = ({
  fieldUniversalIdentifier,
  relationTargetFieldUniversalIdentifier,
  junctionTargetFieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string;
  relationTargetFieldUniversalIdentifier?: string;
  junctionTargetFieldUniversalIdentifier?: string;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: fieldUniversalIdentifier,
    objectMetadataId: 'object-metadata-id',
    type: FieldMetadataType.RELATION,
    relationTargetFieldMetadataUniversalIdentifier:
      relationTargetFieldUniversalIdentifier ?? null,
    universalSettings: isDefined(junctionTargetFieldUniversalIdentifier)
      ? {
          relationType: RelationType.ONE_TO_MANY,
          junctionTargetFieldUniversalIdentifier,
        }
      : null,
  });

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
  flatEntity: buildUniversalFlatFieldMetadata({
    fieldUniversalIdentifier,
    relationTargetFieldUniversalIdentifier: relatedFieldUniversalIdentifier,
    junctionTargetFieldUniversalIdentifier,
  }),
  ...(isDefined(relatedFieldUniversalIdentifier) && {
    additionalCreateActions: [
      {
        type: 'create',
        metadataName: 'fieldMetadata',
        flatEntity: buildUniversalFlatFieldMetadata({
          fieldUniversalIdentifier: relatedFieldUniversalIdentifier,
          relationTargetFieldUniversalIdentifier: fieldUniversalIdentifier,
        }),
      },
    ],
  }),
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

    const relatedFieldId = enrichedAction.additionalCreateActions?.[0]?.id;

    expect(enrichedAction.id).toEqual(expect.any(String));
    expect(relatedFieldId).toEqual(expect.any(String));
    expect(enrichedAction.id).not.toBe(relatedFieldId);
    expect(enrichedAction.fieldIdByUniversalIdentifier?.target).toBe(
      relatedFieldId,
    );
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

  it('should give a folded related field the id already minted for it by an earlier action', () => {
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

    expect(enrichedJunctionAction.additionalCreateActions?.[0]?.id).toBe(
      enrichedTargetAction.id,
    );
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

  it('should give every create folded into an action an id that expansion and preallocation keep', () => {
    const [tab2Action, tab3Action, tab4Action] = [
      'tab-2',
      'tab-3',
      'tab-4',
    ].map((tabUniversalIdentifier) =>
      buildCreatePageLayoutTabAction({
        tabUniversalIdentifier,
        pageLayoutUniversalIdentifier: 'layout',
      }),
    );

    const foldedPageLayoutTabAction: UniversalCreatePageLayoutTabAction = {
      ...buildCreatePageLayoutTabAction({
        tabUniversalIdentifier: 'tab-1',
        pageLayoutUniversalIdentifier: 'layout',
      }),
      additionalCreateActions: [
        { ...tab2Action, id: 'existing-tab-2-id' },
        { ...tab3Action, id: 'existing-tab-3-id' },
        tab4Action,
      ],
    };

    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([foldedPageLayoutTabAction]),
      idByUniversalIdentifierByMetadataName: {
        pageLayoutTab: { 'tab-3': 'external-tab-3-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreatePageLayoutTabAction[];
    const tab4Id = enrichedAction.additionalCreateActions?.[2]?.id;

    expect(
      enrichedAction.additionalCreateActions?.map((action) => action.id),
    ).toEqual(['existing-tab-2-id', 'external-tab-3-id', expect.any(String)]);

    expect(
      expandFoldedCreateActions(workspaceMigration.actions).map((action) =>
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
