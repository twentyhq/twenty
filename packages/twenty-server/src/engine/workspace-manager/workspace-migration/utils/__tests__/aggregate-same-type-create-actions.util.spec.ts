import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateSameTypeCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-type-create-actions.util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';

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
  id: `${universalIdentifier}-id`,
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
  id: `${universalIdentifier}-id`,
});

const buildReport = ({
  createFieldActions = [],
  createPageLayoutTabActions = [],
}: {
  createFieldActions?: UniversalCreateFieldAction[];
  createPageLayoutTabActions?: UniversalCreatePageLayoutTabAction[];
}): OrchestratorActionsReport => ({
  ...createEmptyOrchestratorActionsReport(),
  fieldMetadata: { create: createFieldActions, update: [], delete: [] },
  pageLayoutTab: { create: createPageLayoutTabActions, update: [], delete: [] },
});

const getFoldedUniversalIdentifiers = (
  createActions: (
    | UniversalCreateFieldAction
    | UniversalCreatePageLayoutTabAction
  )[],
) =>
  createActions.map((createAction) => [
    createAction.flatEntity.universalIdentifier,
    ...(createAction.additionalCreateActions ?? []).map(
      (additionalCreateAction) =>
        additionalCreateAction.flatEntity.universalIdentifier,
    ),
  ]);

describe('aggregateSameTypeCreateActions', () => {
  describe('without insert batching', () => {
    it('should fold each relation field with the field on the other side of the relation', () => {
      const result = aggregateSameTypeCreateActions({
        orchestratorActionsReport: buildReport({
          createFieldActions: [
            buildCreateFieldAction({
              universalIdentifier: 'target-task',
              relationTargetFieldUniversalIdentifier: 'attachments',
            }),
            buildCreateFieldAction({
              universalIdentifier: 'standalone',
            }),
            buildCreateFieldAction({
              universalIdentifier: 'attachments',
              relationTargetFieldUniversalIdentifier: 'target-task',
            }),
          ],
        }),
      });

      expect(
        getFoldedUniversalIdentifiers(result.fieldMetadata.create),
      ).toEqual([['target-task', 'attachments'], ['standalone']]);
      expect(
        result.fieldMetadata.create[0].additionalCreateActions?.[0]?.id,
      ).toBe('attachments-id');
    });

    it('should keep a relation field alone when the other side is not created', () => {
      const createFieldAction = buildCreateFieldAction({
        universalIdentifier: 'new-relation',
        relationTargetFieldUniversalIdentifier: 'existing-field',
      });

      const result = aggregateSameTypeCreateActions({
        orchestratorActionsReport: buildReport({
          createFieldActions: [createFieldAction],
        }),
      });

      expect(result.fieldMetadata.create).toEqual([createFieldAction]);
    });

    it('should keep every other create on its own', () => {
      const createPageLayoutTabActions = ['tab-1', 'tab-2'].map(
        buildCreatePageLayoutTabAction,
      );

      const result = aggregateSameTypeCreateActions({
        orchestratorActionsReport: buildReport({ createPageLayoutTabActions }),
      });

      expect(result.pageLayoutTab.create).toEqual(createPageLayoutTabActions);
    });
  });

  describe('with insert batching', () => {
    it('should fold every create of a metadata into its first create, in builder order', () => {
      const result = aggregateSameTypeCreateActions({
        orchestratorActionsReport: buildReport({
          createFieldActions: [
            buildCreateFieldAction({
              universalIdentifier: 'target-task',
              relationTargetFieldUniversalIdentifier: 'attachments',
            }),
            buildCreateFieldAction({ universalIdentifier: 'standalone' }),
            buildCreateFieldAction({
              universalIdentifier: 'attachments',
              relationTargetFieldUniversalIdentifier: 'target-task',
            }),
          ],
          createPageLayoutTabActions: ['tab-1', 'tab-2', 'tab-3'].map(
            buildCreatePageLayoutTabAction,
          ),
        }),
        isInsertBatchingEnabled: true,
      });

      expect(
        getFoldedUniversalIdentifiers(result.fieldMetadata.create),
      ).toEqual([['target-task', 'standalone', 'attachments']]);
      expect(
        getFoldedUniversalIdentifiers(result.pageLayoutTab.create),
      ).toEqual([['tab-1', 'tab-2', 'tab-3']]);
      expect(
        result.pageLayoutTab.create[0].additionalCreateActions?.map(
          (createAction) => createAction.id,
        ),
      ).toEqual(['tab-2-id', 'tab-3-id']);
    });

    it('should keep a single create as is', () => {
      const createPageLayoutTabAction = buildCreatePageLayoutTabAction('tab-1');

      const result = aggregateSameTypeCreateActions({
        orchestratorActionsReport: buildReport({
          createPageLayoutTabActions: [createPageLayoutTabAction],
        }),
        isInsertBatchingEnabled: true,
      });

      expect(result.pageLayoutTab.create).toEqual([createPageLayoutTabAction]);
    });
  });
});
