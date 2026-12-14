import { SYSTEM_VIEW_KEYS } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { computeSystemRecordFormPageLayoutToCreate } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/compute-system-record-form-page-layout-to-create.util';
import { computeSystemRecordPageLayoutToCreate } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/compute-system-record-page-layout-to-create.util';
import { computeSystemViewToCreate } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/compute-system-view-to-create.util';

type ParentFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  | 'flatObjectMetadataMaps'
  | 'flatPageLayoutMaps'
  | 'flatPageLayoutTabMaps'
  | 'flatViewMaps'
>;

const computeSystemViewsAndPageLayouts = (
  objectMetadata: FlatObjectMetadata,
) => {
  const { applicationUniversalIdentifier } = objectMetadata;
  const indexView = computeSystemViewToCreate({
    objectMetadata,
    applicationUniversalIdentifier,
    viewKey: SYSTEM_VIEW_KEYS.INDEX,
  });
  const recordPageFieldsView = computeSystemViewToCreate({
    objectMetadata,
    applicationUniversalIdentifier,
    viewKey: SYSTEM_VIEW_KEYS.FIELDS_WIDGET,
  });
  const recordPage = computeSystemRecordPageLayoutToCreate({
    objectMetadata,
    applicationUniversalIdentifier,
    recordPageFieldsViewUniversalIdentifier:
      recordPageFieldsView.universalIdentifier,
  });
  const recordForm = computeSystemRecordFormPageLayoutToCreate({
    objectMetadata,
    applicationUniversalIdentifier,
  });

  return {
    viewsAndPageLayouts: [
      indexView,
      recordPageFieldsView,
      ...recordPage.pageLayouts,
      recordForm.pageLayout,
    ],
    pageLayoutTabs: [...recordPage.pageLayoutTabs, recordForm.pageLayoutTab],
  };
};

// A parent is the view, page layout or tab that holds an entity
export const buildObjectUniversalIdentifierByParentUniversalIdentifier = (
  allFlatEntityMapsList: ParentFlatEntityMaps[],
): Map<string | undefined, string | null | undefined> => {
  const listFlatEntities = <TKey extends keyof ParentFlatEntityMaps>(
    flatEntityMapsKey: TKey,
  ) =>
    allFlatEntityMapsList
      .flatMap((allFlatEntityMaps) =>
        Object.values(
          allFlatEntityMaps[flatEntityMapsKey].byUniversalIdentifier,
        ),
      )
      .filter(isDefined);

  // The system views and page layouts of a new object are only added once it is created
  const systemEntities = listFlatEntities('flatObjectMetadataMaps').map(
    computeSystemViewsAndPageLayouts,
  );

  const objectUniversalIdentifierByParentUniversalIdentifier = new Map<
    string | undefined,
    string | null | undefined
  >();

  for (const viewOrPageLayout of [
    ...systemEntities.flatMap(({ viewsAndPageLayouts }) => viewsAndPageLayouts),
    ...listFlatEntities('flatViewMaps'),
    ...listFlatEntities('flatPageLayoutMaps'),
  ]) {
    objectUniversalIdentifierByParentUniversalIdentifier.set(
      viewOrPageLayout.universalIdentifier,
      viewOrPageLayout.objectMetadataUniversalIdentifier,
    );
  }

  for (const pageLayoutTab of [
    ...systemEntities.flatMap(({ pageLayoutTabs }) => pageLayoutTabs),
    ...listFlatEntities('flatPageLayoutTabMaps'),
  ]) {
    objectUniversalIdentifierByParentUniversalIdentifier.set(
      pageLayoutTab.universalIdentifier,
      objectUniversalIdentifierByParentUniversalIdentifier.get(
        pageLayoutTab.pageLayoutUniversalIdentifier,
      ),
    );
  }

  return objectUniversalIdentifierByParentUniversalIdentifier;
};
