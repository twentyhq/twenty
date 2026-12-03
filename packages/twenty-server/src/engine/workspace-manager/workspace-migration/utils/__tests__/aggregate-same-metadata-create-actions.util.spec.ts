import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateSameMetadataCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-metadata-create-actions.util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';

const buildCreateFieldAction = (
  universalIdentifier: string,
): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntity: getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'object-metadata-id',
    type: FieldMetadataType.TEXT,
    name: universalIdentifier,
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

describe('aggregateSameMetadataCreateActions', () => {
  it('should fold every create of a metadata into its first create, in builder order', () => {
    const [tab1, tab2, tab3] = ['tab-1', 'tab-2', 'tab-3'].map(
      buildCreatePageLayoutTabAction,
    );
    const [field1, field2] = ['field-1', 'field-2'].map(buildCreateFieldAction);

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: { create: [field1, field2], update: [], delete: [] },
      pageLayoutTab: { create: [tab1, tab2, tab3], update: [], delete: [] },
    };

    const result = aggregateSameMetadataCreateActions({
      orchestratorActionsReport: input,
    });

    expect(result.pageLayoutTab.create).toEqual([
      { ...tab1, additionalCreateActions: [tab2, tab3] },
    ]);
    expect(result.fieldMetadata.create).toEqual([
      { ...field1, additionalCreateActions: [field2] },
    ]);
  });

  it('should keep a single create as is', () => {
    const tab = buildCreatePageLayoutTabAction('tab-1');

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      pageLayoutTab: { create: [tab], update: [], delete: [] },
    };

    expect(
      aggregateSameMetadataCreateActions({ orchestratorActionsReport: input })
        .pageLayoutTab.create,
    ).toEqual([tab]);
  });
});
