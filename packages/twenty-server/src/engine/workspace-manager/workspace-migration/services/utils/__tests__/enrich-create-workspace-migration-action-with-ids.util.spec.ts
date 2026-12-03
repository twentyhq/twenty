import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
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
  universalFlatFieldMetadatas,
}: {
  universalFlatFieldMetadatas: ReturnType<
    typeof buildUniversalFlatFieldMetadata
  >[];
}): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntities: universalFlatFieldMetadatas,
});

const buildCreatePageLayoutTabAction = ({
  tabUniversalIdentifiers,
}: {
  tabUniversalIdentifiers: string[];
}): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntities: tabUniversalIdentifiers.map((universalIdentifier) =>
    buildUniversalFlatPageLayoutTab({
      universalIdentifier,
      pageLayoutUniversalIdentifier: 'layout',
    }),
  ),
});

const buildWorkspaceMigration = (
  actions: SpecMigrationAction[],
): WorkspaceMigration => ({
  applicationUniversalIdentifier: 'app',
  actions,
});

describe('enrichCreateWorkspaceMigrationActionsWithIds', () => {
  it('should assign an id to every created field', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreateFieldAction({
          universalFlatFieldMetadatas: [
            buildUniversalFlatFieldMetadata({ fieldUniversalIdentifier: 'a' }),
            buildUniversalFlatFieldMetadata({ fieldUniversalIdentifier: 'b' }),
          ],
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.idByUniversalIdentifier).toEqual({
      a: expect.any(String),
      b: expect.any(String),
    });
    expect(enrichedAction.idByUniversalIdentifier?.a).not.toBe(
      enrichedAction.idByUniversalIdentifier?.b,
    );
  });

  it('should reference the id the relation target is created with', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreateFieldAction({
          universalFlatFieldMetadatas: [
            buildUniversalFlatFieldMetadata({
              fieldUniversalIdentifier: 'source',
              relationTargetFieldUniversalIdentifier: 'target',
            }),
            buildUniversalFlatFieldMetadata({
              fieldUniversalIdentifier: 'target',
            }),
          ],
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.idByUniversalIdentifier?.target).toEqual(
      expect.any(String),
    );
    expect(enrichedAction.fieldIdByUniversalIdentifier).toEqual({
      target: enrichedAction.idByUniversalIdentifier?.target,
    });
  });

  it('should resolve a junction target field id to the id the target is created with', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreateFieldAction({
          universalFlatFieldMetadatas: [
            buildUniversalFlatFieldMetadata({
              fieldUniversalIdentifier: 'junction',
              junctionTargetFieldUniversalIdentifier: 'target',
            }),
          ],
        }),
        buildCreateFieldAction({
          universalFlatFieldMetadatas: [
            buildUniversalFlatFieldMetadata({
              fieldUniversalIdentifier: 'target',
            }),
          ],
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedJunctionAction, enrichedTargetAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedJunctionAction.fieldIdByUniversalIdentifier?.target).toBe(
      enrichedTargetAction.idByUniversalIdentifier?.target,
    );
  });

  it('should use the provided external field id over a generated one', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreateFieldAction({
          universalFlatFieldMetadatas: [
            buildUniversalFlatFieldMetadata({ fieldUniversalIdentifier: 'a' }),
          ],
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {
        fieldMetadata: { a: 'external-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreateFieldAction[];

    expect(enrichedAction.idByUniversalIdentifier?.a).toBe('external-id');
  });

  it('should keep existing ids, prefer provided ids, mint the missing ones and preallocate all of them', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        {
          ...buildCreatePageLayoutTabAction({
            tabUniversalIdentifiers: ['tab-1', 'tab-2', 'tab-3'],
          }),
          idByUniversalIdentifier: {
            'tab-1': 'existing-tab-1-id',
            'tab-2': 'existing-tab-2-id',
          },
        },
      ]),
      idByUniversalIdentifierByMetadataName: {
        pageLayoutTab: { 'tab-2': 'external-tab-2-id' },
      },
    });

    const [enrichedAction] =
      workspaceMigration.actions as UniversalCreatePageLayoutTabAction[];

    expect(enrichedAction.idByUniversalIdentifier).toEqual({
      'tab-1': 'existing-tab-1-id',
      'tab-2': 'external-tab-2-id',
      'tab-3': expect.any(String),
    });
    expect(
      buildPreallocatedIdByUniversalIdentifierFromActions(
        workspaceMigration.actions,
      ).pageLayoutTab,
    ).toEqual(enrichedAction.idByUniversalIdentifier);
  });
});
