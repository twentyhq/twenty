import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type TwentyStandardAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/types/twenty-standard-all-flat-entity-maps.type';

export const CALL_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.call.universalIdentifier,
  STANDARD_OBJECTS.callParticipant.universalIdentifier,
  STANDARD_OBJECTS.callTarget.universalIdentifier,
];

export type CallStandardUniversalIdentifiers = {
  objectMetadata: string[];
  fieldMetadata: string[];
  fieldMetadataOption: string[];
  index: string[];
  searchFieldMetadata: string[];
  pageLayout: string[];
  pageLayoutTab: string[];
  pageLayoutWidget: string[];
  commandMenuItem: string[];
};

export const collectCallStandardUniversalIdentifiers = ({
  standardAllFlatEntityMaps,
}: {
  standardAllFlatEntityMaps: Pick<
    TwentyStandardAllFlatEntityMaps,
    | 'flatFieldMetadataMaps'
    | 'flatFieldMetadataOptionMaps'
    | 'flatIndexMaps'
    | 'flatSearchFieldMetadataMaps'
    | 'flatPageLayoutMaps'
    | 'flatPageLayoutTabMaps'
    | 'flatPageLayoutWidgetMaps'
    | 'flatCommandMenuItemMaps'
  >;
}): CallStandardUniversalIdentifiers => {
  const objectUniversalIdentifiers = new Set(
    CALL_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  );

  const fieldMetadata = Object.values(
    standardAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatFieldMetadata) =>
        objectUniversalIdentifiers.has(
          flatFieldMetadata.objectMetadataUniversalIdentifier,
        ) ||
        (isDefined(
          flatFieldMetadata.relationTargetObjectMetadataUniversalIdentifier,
        ) &&
          objectUniversalIdentifiers.has(
            flatFieldMetadata.relationTargetObjectMetadataUniversalIdentifier,
          )),
    )
    .map((flatFieldMetadata) => flatFieldMetadata.universalIdentifier);
  const fieldUniversalIdentifiers = new Set(fieldMetadata);

  const fieldMetadataOption = Object.values(
    standardAllFlatEntityMaps.flatFieldMetadataOptionMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatFieldMetadataOption) =>
      fieldUniversalIdentifiers.has(
        flatFieldMetadataOption.fieldMetadataUniversalIdentifier,
      ),
    )
    .map(
      (flatFieldMetadataOption) => flatFieldMetadataOption.universalIdentifier,
    );

  const index = Object.values(
    standardAllFlatEntityMaps.flatIndexMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatIndexMetadata) =>
        objectUniversalIdentifiers.has(
          flatIndexMetadata.objectMetadataUniversalIdentifier,
        ) ||
        flatIndexMetadata.universalIdentifier ===
          STANDARD_OBJECTS.callRecording.indexes.callIdIndex
            .universalIdentifier,
    )
    .map((flatIndexMetadata) => flatIndexMetadata.universalIdentifier);

  const searchFieldMetadata = Object.values(
    standardAllFlatEntityMaps.flatSearchFieldMetadataMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatSearchFieldMetadata) =>
      objectUniversalIdentifiers.has(
        flatSearchFieldMetadata.objectMetadataUniversalIdentifier,
      ),
    )
    .map(
      (flatSearchFieldMetadata) => flatSearchFieldMetadata.universalIdentifier,
    );

  const pageLayout = Object.values(
    standardAllFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    // Record pages bind to views this command does not create: they come with
    // upgrade:2-72:sync-call-views-and-record-pages
    .filter(
      (flatPageLayout) =>
        flatPageLayout.type === PageLayoutType.RECORD_FORM &&
        isDefined(flatPageLayout.objectMetadataUniversalIdentifier) &&
        objectUniversalIdentifiers.has(
          flatPageLayout.objectMetadataUniversalIdentifier,
        ),
    )
    .map((flatPageLayout) => flatPageLayout.universalIdentifier);
  const pageLayoutUniversalIdentifiers = new Set(pageLayout);

  const pageLayoutTab = Object.values(
    standardAllFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatPageLayoutTab) =>
      pageLayoutUniversalIdentifiers.has(
        flatPageLayoutTab.pageLayoutUniversalIdentifier,
      ),
    )
    .map((flatPageLayoutTab) => flatPageLayoutTab.universalIdentifier);
  const pageLayoutTabUniversalIdentifiers = new Set(pageLayoutTab);

  const pageLayoutWidget = Object.values(
    standardAllFlatEntityMaps.flatPageLayoutWidgetMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatPageLayoutWidget) =>
      pageLayoutTabUniversalIdentifiers.has(
        flatPageLayoutWidget.pageLayoutTabUniversalIdentifier,
      ),
    )
    .map((flatPageLayoutWidget) => flatPageLayoutWidget.universalIdentifier);

  const commandMenuItem = Object.values(
    standardAllFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatCommandMenuItem) =>
        isDefined(
          flatCommandMenuItem.navigationTargetObjectMetadataUniversalIdentifier,
        ) &&
        objectUniversalIdentifiers.has(
          flatCommandMenuItem.navigationTargetObjectMetadataUniversalIdentifier,
        ),
    )
    .map((flatCommandMenuItem) => flatCommandMenuItem.universalIdentifier);

  return {
    objectMetadata: CALL_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
    fieldMetadata,
    fieldMetadataOption,
    index,
    searchFieldMetadata,
    pageLayout,
    pageLayoutTab,
    pageLayoutWidget,
    commandMenuItem,
  };
};
