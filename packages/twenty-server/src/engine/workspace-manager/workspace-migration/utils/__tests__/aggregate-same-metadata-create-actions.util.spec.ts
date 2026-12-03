import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateSameMetadataCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-metadata-create-actions.util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';

const buildUniversalFlatFieldMetadata = (universalIdentifier: string) =>
  getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'object-metadata-id',
    type: FieldMetadataType.TEXT,
    name: universalIdentifier,
  });

const buildUniversalFlatTab = (universalIdentifier: string) =>
  buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier: 'layout',
  });

const buildCreatePageLayoutTabAction = (
  universalIdentifier: string,
): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntities: [buildUniversalFlatTab(universalIdentifier)],
  idByUniversalIdentifier: {
    [universalIdentifier]: `${universalIdentifier}-id`,
  },
});

describe('aggregateSameMetadataCreateActions', () => {
  it('should merge every create of a metadata into one action, in builder order', () => {
    const fieldCreateActions: UniversalCreateFieldAction[] = [
      {
        type: 'create',
        metadataName: 'fieldMetadata',
        flatEntities: [buildUniversalFlatFieldMetadata('field-1')],
        fieldIdByUniversalIdentifier: { 'field-2': 'field-2-id' },
      },
      {
        type: 'create',
        metadataName: 'fieldMetadata',
        flatEntities: [buildUniversalFlatFieldMetadata('field-2')],
        fieldIdByUniversalIdentifier: { 'field-1': 'field-1-id' },
      },
    ];

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: { create: fieldCreateActions, update: [], delete: [] },
      pageLayoutTab: {
        create: ['tab-1', 'tab-2', 'tab-3'].map(buildCreatePageLayoutTabAction),
        update: [],
        delete: [],
      },
    };

    const result = aggregateSameMetadataCreateActions({
      orchestratorActionsReport: input,
    });

    expect(result.pageLayoutTab.create).toEqual([
      {
        type: 'create',
        metadataName: 'pageLayoutTab',
        flatEntities: ['tab-1', 'tab-2', 'tab-3'].map(buildUniversalFlatTab),
        idByUniversalIdentifier: {
          'tab-1': 'tab-1-id',
          'tab-2': 'tab-2-id',
          'tab-3': 'tab-3-id',
        },
      },
    ]);
    expect(result.fieldMetadata.create).toEqual([
      {
        type: 'create',
        metadataName: 'fieldMetadata',
        flatEntities: ['field-1', 'field-2'].map(
          buildUniversalFlatFieldMetadata,
        ),
        fieldIdByUniversalIdentifier: {
          'field-1': 'field-1-id',
          'field-2': 'field-2-id',
        },
      },
    ]);
  });

  it('should keep a single create as is', () => {
    const createPageLayoutTabAction = buildCreatePageLayoutTabAction('tab-1');

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      pageLayoutTab: {
        create: [createPageLayoutTabAction],
        update: [],
        delete: [],
      },
    };

    expect(
      aggregateSameMetadataCreateActions({ orchestratorActionsReport: input })
        .pageLayoutTab.create,
    ).toEqual([createPageLayoutTabAction]);
  });
});
