import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  CALL_VIEW_AND_RECORD_PAGE_OBJECT_UNIVERSAL_IDENTIFIERS,
  collectCallViewAndRecordPageUniversalIdentifiers,
} from 'src/database/commands/upgrade-version-command/2-72/utils/collect-call-view-and-record-page-universal-identifiers.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

describe('collectCallViewAndRecordPageUniversalIdentifiers', () => {
  const { allFlatEntityMaps: standardAllFlatEntityMaps } =
    computeTwentyStandardApplicationAllFlatEntityMaps({
      now: '2026-12-08T00:00:00.000Z',
      workspaceId: '20202020-1111-4111-8111-111111111111',
      twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
    });
  const universalIdentifiers =
    collectCallViewAndRecordPageUniversalIdentifiers();
  const callObjectUniversalIdentifiers = new Set(
    CALL_VIEW_AND_RECORD_PAGE_OBJECT_UNIVERSAL_IDENTIFIERS,
  );

  const getStandardUniversalIdentifiers = <
    TFlatEntity extends { universalIdentifier: string },
  >(
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>,
    predicate: (flatEntity: TFlatEntity) => boolean,
  ) =>
    Object.values(byUniversalIdentifier)
      .filter(isDefined)
      .filter(predicate)
      .map(({ universalIdentifier }) => universalIdentifier)
      .sort();

  const standardViews = getStandardUniversalIdentifiers(
    standardAllFlatEntityMaps.flatViewMaps.byUniversalIdentifier,
    (flatView) =>
      callObjectUniversalIdentifiers.has(
        flatView.objectMetadataUniversalIdentifier,
      ),
  );
  const standardPageLayouts = getStandardUniversalIdentifiers(
    standardAllFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier,
    (flatPageLayout) =>
      flatPageLayout.type === PageLayoutType.RECORD_PAGE &&
      isDefined(flatPageLayout.objectMetadataUniversalIdentifier) &&
      callObjectUniversalIdentifiers.has(
        flatPageLayout.objectMetadataUniversalIdentifier,
      ),
  );
  const standardPageLayoutTabs = getStandardUniversalIdentifiers(
    standardAllFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier,
    (flatPageLayoutTab) =>
      standardPageLayouts.includes(
        flatPageLayoutTab.pageLayoutUniversalIdentifier,
      ),
  );

  it('collects every view of the call and call participant objects', () => {
    expect(standardViews).toHaveLength(4);
    expect([...universalIdentifiers.view].sort()).toEqual(standardViews);
  });

  it('collects every field and field group of those views', () => {
    expect([...universalIdentifiers.viewField].sort()).toEqual(
      getStandardUniversalIdentifiers(
        standardAllFlatEntityMaps.flatViewFieldMaps.byUniversalIdentifier,
        (flatViewField) =>
          standardViews.includes(flatViewField.viewUniversalIdentifier),
      ),
    );
    expect([...universalIdentifiers.viewFieldGroup].sort()).toEqual(
      getStandardUniversalIdentifiers(
        standardAllFlatEntityMaps.flatViewFieldGroupMaps.byUniversalIdentifier,
        (flatViewFieldGroup) =>
          standardViews.includes(flatViewFieldGroup.viewUniversalIdentifier),
      ),
    );
  });

  it('collects the record pages with their tabs and widgets, and no creation form', () => {
    expect(standardPageLayouts).toHaveLength(2);
    expect([...universalIdentifiers.pageLayout].sort()).toEqual(
      standardPageLayouts,
    );
    expect([...universalIdentifiers.pageLayoutTab].sort()).toEqual(
      standardPageLayoutTabs,
    );
    expect([...universalIdentifiers.pageLayoutWidget].sort()).toEqual(
      getStandardUniversalIdentifiers(
        standardAllFlatEntityMaps.flatPageLayoutWidgetMaps
          .byUniversalIdentifier,
        (flatPageLayoutWidget) =>
          standardPageLayoutTabs.includes(
            flatPageLayoutWidget.pageLayoutTabUniversalIdentifier,
          ),
      ),
    );
  });

  it('leaves call targets without views', () => {
    expect(Object.keys(STANDARD_OBJECTS.callTarget.views)).toHaveLength(0);
  });
});
