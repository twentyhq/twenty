import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import {
  type UniversalCreatePageLayoutTabAction,
  type UniversalDeletePageLayoutTabAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { groupWorkspaceMigrationActionsIntoBatches } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/group-workspace-migration-actions-into-batches.util';

const buildCreateFieldAction = ({
  universalIdentifier,
  relationTargetFieldUniversalIdentifier,
}: {
  universalIdentifier: string;
  relationTargetFieldUniversalIdentifier?: string;
}): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntity: getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'object-metadata-id',
    type: FieldMetadataType.RELATION,
    name: universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      relationTargetFieldUniversalIdentifier ?? null,
  }),
});

const buildCreatePageLayoutTabAction = (
  universalIdentifier: string,
): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntity: buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier: 'layout',
  }),
});

const buildDeletePageLayoutTabAction = (
  universalIdentifier: string,
): UniversalDeletePageLayoutTabAction => ({
  type: 'delete',
  metadataName: 'pageLayoutTab',
  universalIdentifier,
  flatEntity: {
    ...buildUniversalFlatPageLayoutTab({
      universalIdentifier,
      pageLayoutUniversalIdentifier: 'layout',
    }),
    widgetUniversalIdentifiers: [],
  },
});

const getBatchUniversalIdentifiers = (
  batches: AllUniversalWorkspaceMigrationAction[][],
) =>
  batches.map((batch) =>
    batch.map((action) =>
      action.type === 'create'
        ? action.flatEntity.universalIdentifier
        : action.universalIdentifier,
    ),
  );

const actions: AllUniversalWorkspaceMigrationAction[] = [
  buildCreateFieldAction({
    universalIdentifier: 'target-task',
    relationTargetFieldUniversalIdentifier: 'attachments',
  }),
  buildCreateFieldAction({
    universalIdentifier: 'attachments',
    relationTargetFieldUniversalIdentifier: 'target-task',
  }),
  buildCreateFieldAction({ universalIdentifier: 'standalone' }),
  buildCreatePageLayoutTabAction('tab-1'),
  buildCreatePageLayoutTabAction('tab-2'),
  buildDeletePageLayoutTabAction('tab-0'),
  buildDeletePageLayoutTabAction('tab-00'),
  buildCreatePageLayoutTabAction('tab-3'),
];

describe('groupWorkspaceMigrationActionsIntoBatches', () => {
  it('should only batch the two sides of a relation when insert batching is disabled', () => {
    expect(
      getBatchUniversalIdentifiers(
        groupWorkspaceMigrationActionsIntoBatches({
          actions,
          isInsertBatchingEnabled: false,
        }),
      ),
    ).toEqual([
      ['target-task', 'attachments'],
      ['standalone'],
      ['tab-1'],
      ['tab-2'],
      ['tab-0'],
      ['tab-00'],
      ['tab-3'],
    ]);
  });

  it('should batch consecutive creates of the same metadata when insert batching is enabled', () => {
    expect(
      getBatchUniversalIdentifiers(
        groupWorkspaceMigrationActionsIntoBatches({
          actions,
          isInsertBatchingEnabled: true,
        }),
      ),
    ).toEqual([
      ['target-task', 'attachments', 'standalone'],
      ['tab-1', 'tab-2'],
      ['tab-0'],
      ['tab-00'],
      ['tab-3'],
    ]);
  });
});
