import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';

type SpecMigrationAction =
  | UniversalCreateFieldAction
  | UniversalCreatePageLayoutTabAction;

const buildCreateFieldAction = ({
  fieldUniversalIdentifier,
  relationTargetFieldUniversalIdentifier,
  junctionTargetFieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string;
  relationTargetFieldUniversalIdentifier?: string;
  junctionTargetFieldUniversalIdentifier?: string;
}): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntity: getFlatFieldMetadataMock({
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

  it('should give the field on the other side of a relation the id its pair references', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreateFieldAction({
          fieldUniversalIdentifier: 'source',
          relationTargetFieldUniversalIdentifier: 'target',
        }),
        buildCreateFieldAction({
          fieldUniversalIdentifier: 'target',
          relationTargetFieldUniversalIdentifier: 'source',
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedSourceAction, enrichedTargetAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedSourceAction.id).toEqual(expect.any(String));
    expect(enrichedTargetAction.id).toEqual(expect.any(String));
    expect(enrichedSourceAction.id).not.toBe(enrichedTargetAction.id);
    expect(enrichedSourceAction.fieldIdByUniversalIdentifier?.target).toBe(
      enrichedTargetAction.id,
    );
    expect(enrichedTargetAction.fieldIdByUniversalIdentifier?.source).toBe(
      enrichedSourceAction.id,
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
});
