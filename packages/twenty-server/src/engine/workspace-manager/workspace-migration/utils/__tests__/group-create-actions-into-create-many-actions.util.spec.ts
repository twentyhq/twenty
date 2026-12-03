import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { groupCreateActionsIntoCreateManyActions } from 'src/engine/workspace-manager/workspace-migration/utils/group-create-actions-into-create-many-actions.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreateObjectAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';
import {
  type UniversalCreatePageLayoutAction,
  type UniversalDeletePageLayoutAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/types/workspace-migration-page-layout-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';

const createObject = (
  universalIdentifier: string,
): UniversalCreateObjectAction => ({
  type: 'create',
  metadataName: 'objectMetadata',
  flatEntity: getFlatObjectMetadataMock({
    universalIdentifier,
    nameSingular: universalIdentifier,
    namePlural: `${universalIdentifier}s`,
  }),
  universalFlatFieldMetadatas: [],
});

const createField = (
  universalIdentifier: string,
): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntity: getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'company',
    objectMetadataUniversalIdentifier: 'company',
    type: FieldMetadataType.TEXT,
    name: universalIdentifier,
  }),
});

const createPageLayout = (
  universalIdentifier: string,
): UniversalCreatePageLayoutAction => ({
  type: 'create',
  metadataName: 'pageLayout',
  flatEntity: buildUniversalFlatPageLayout({ universalIdentifier }),
});

const deletePageLayout = (
  universalIdentifier: string,
): UniversalDeletePageLayoutAction => ({
  type: 'delete',
  metadataName: 'pageLayout',
  universalIdentifier,
  flatEntity: {
    ...buildUniversalFlatPageLayout({ universalIdentifier }),
    ...getUniversalFlatEntityEmptyForeignKeyAggregators({
      metadataName: 'pageLayout',
    }),
  },
});

const createPageLayoutTab = ({
  universalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  universalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntity: buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier,
  }),
});

describe('groupCreateActionsIntoCreateManyActions', () => {
  it('should turn each run of consecutive batchable creates of one metadata name into a createMany and keep everything else in place', () => {
    const companyObject = createObject('company');
    const personObject = createObject('person');
    const companyLayout = createPageLayout('company-layout');
    const personLayout = createPageLayout('person-layout');
    const companyNameField = createField('company-name');
    const companyMainTab = createPageLayoutTab({
      universalIdentifier: 'company-main-tab',
      pageLayoutUniversalIdentifier: 'company-layout',
    });
    const companyNotesTab = createPageLayoutTab({
      universalIdentifier: 'company-notes-tab',
      pageLayoutUniversalIdentifier: 'company-layout',
    });
    const personMainTab = createPageLayoutTab({
      universalIdentifier: 'person-main-tab',
      pageLayoutUniversalIdentifier: 'person-layout',
    });
    const oldLayoutDeletion = deletePageLayout('old-layout');
    const pipelineLayout = createPageLayout('pipeline-layout');

    const groupedActions = groupCreateActionsIntoCreateManyActions([
      companyObject,
      personObject,
      companyLayout,
      personLayout,
      companyNameField,
      companyMainTab,
      companyNotesTab,
      personMainTab,
      oldLayoutDeletion,
      pipelineLayout,
    ]);

    expect(groupedActions).toEqual([
      companyObject,
      personObject,
      {
        type: 'createMany',
        metadataName: 'pageLayout',
        actions: [companyLayout, personLayout],
      },
      companyNameField,
      {
        type: 'createMany',
        metadataName: 'pageLayoutTab',
        actions: [companyMainTab, companyNotesTab, personMainTab],
      },
      oldLayoutDeletion,
      pipelineLayout,
    ]);
  });
});
