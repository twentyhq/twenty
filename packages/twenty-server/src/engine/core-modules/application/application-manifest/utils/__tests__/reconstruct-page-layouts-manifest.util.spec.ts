import {
  type PageLayoutManifest,
  type PageLayoutTabManifest,
  type PageLayoutWidgetManifest,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  AggregateOperations,
  FieldMetadataType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getEmptyWorkspaceConversionArgumentsMock } from 'src/engine/core-modules/application/application-manifest/__mocks__/get-empty-workspace-conversion-arguments.mock';
import { fromPageLayoutManifestToUniversalFlatPageLayout } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-manifest-to-universal-flat-page-layout.util';
import { fromPageLayoutTabManifestToUniversalFlatPageLayoutTab } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-tab-manifest-to-universal-flat-page-layout-tab.util';
import { fromFrontComponentManifestToUniversalFlatFrontComponent } from 'src/engine/core-modules/application/application-manifest/converters/from-front-component-manifest-to-universal-flat-front-component.util';
import { fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-widget-manifest-to-universal-flat-page-layout-widget.util';
import { fromViewManifestToUniversalFlatView } from 'src/engine/core-modules/application/application-manifest/converters/from-view-manifest-to-universal-flat-view.util';
import { getApplicationSubAllFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/get-application-sub-all-flat-entity-maps.util';
import { getPrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/utils/get-private-universal-identifiers-by-metadata-name.util';
import { reconstructPageLayoutsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-page-layouts-manifest.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatFrontComponent } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { normalizePageLayoutTabManifestOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/normalize-page-layout-tab-manifest-or-throw.test-util';

const APP_ID = 'application-id';
const WORKSPACE_ID = 'workspace-id';
const NOW = '2026-09-08T10:00:00.000Z';
const APP_UID = '11111111-1111-4111-8111-111111111111';
const PET_UID = '22222222-2222-4222-8222-222222222222';
const NAME_FIELD_UID = '33333333-3333-4333-8333-333333333333';
const FRONT_COMPONENT_UID = '44444444-4444-4444-8444-444444444444';
const MISSING_UID = '55555555-5555-4555-8555-555555555555';
const ALL_PETS_VIEW_UID = '66666666-6666-4666-8666-666666666666';
const PET_PAGE_UID = '77777777-7777-4777-8777-777777777777';
const ENGINE_PAGE_UID = '88888888-8888-4888-8888-888888888888';
const COMPANY_PAGE_UID = '99999999-9999-4999-8999-999999999999';
const NAMELESS_PAGE_UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DETAILS_TAB_UID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OVERVIEW_TAB_UID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ENGINE_TAB_UID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const EXTRA_TAB_UID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const COMPANY_TAB_UID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const COMPANY_HOME_TAB_UID = '12121212-1212-4121-8121-121212121212';
const EXPORTED_OBJECT_UNIVERSAL_IDENTIFIERS = new Set([PET_UID]);
const UNKNOWN_REFERENCE: Record<string, string> = {
  workflowUniversalIdentifier: MISSING_UID,
};

const buildMaps = ({
  objects = [],
  fields = [],
  views = [],
  frontComponents = [],
  pageLayouts = [],
  pageLayoutTabs = [],
  pageLayoutWidgets = [],
}: {
  objects?: FlatObjectMetadata[];
  fields?: FlatFieldMetadata[];
  views?: FlatView[];
  frontComponents?: FlatFrontComponent[];
  pageLayouts?: FlatPageLayout[];
  pageLayoutTabs?: FlatPageLayoutTab[];
  pageLayoutWidgets?: FlatPageLayoutWidget[];
}): AllFlatEntityMaps => {
  const maps = createEmptyAllFlatEntityMaps();

  return {
    ...maps,
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: objects,
      flatEntityMaps: maps.flatObjectMetadataMaps,
    }),
    flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: fields,
      flatEntityMaps: maps.flatFieldMetadataMaps,
    }),
    flatViewMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: views,
      flatEntityMaps: maps.flatViewMaps,
    }),
    flatFrontComponentMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: frontComponents,
      flatEntityMaps: maps.flatFrontComponentMaps,
    }),
    flatPageLayoutMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: pageLayouts,
      flatEntityMaps: maps.flatPageLayoutMaps,
    }),
    flatPageLayoutTabMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: pageLayoutTabs,
      flatEntityMaps: maps.flatPageLayoutTabMaps,
    }),
    flatPageLayoutWidgetMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: pageLayoutWidgets,
      flatEntityMaps: maps.flatPageLayoutWidgetMaps,
    }),
  };
};

const petObject = getFlatObjectMetadataMock({
  universalIdentifier: PET_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
  nameSingular: 'pet',
  namePlural: 'pets',
  labelIdentifierFieldMetadataUniversalIdentifier: NAME_FIELD_UID,
});

const nameField = getFlatFieldMetadataMock({
  universalIdentifier: NAME_FIELD_UID,
  name: 'name',
  objectMetadataId: petObject.id,
  objectMetadataUniversalIdentifier: PET_UID,
  applicationId: APP_ID,
  applicationUniversalIdentifier: APP_UID,
  type: FieldMetadataType.TEXT,
});

const allPetsView: FlatView = {
  ...fromViewManifestToUniversalFlatView({
    viewManifest: {
      universalIdentifier: ALL_PETS_VIEW_UID,
      name: 'All pets',
      objectUniversalIdentifier: PET_UID,
    },
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  }),
  id: `${ALL_PETS_VIEW_UID}-id`,
  workspaceId: WORKSPACE_ID,
  applicationId: APP_ID,
  objectMetadataId: petObject.id,
  kanbanAggregateOperationFieldMetadataId: null,
  calendarFieldMetadataId: null,
  calendarEndFieldMetadataId: null,
  listPinnedFieldMetadataId: null,
  mainGroupByFieldMetadataId: null,
  overrides: null,
  viewFieldIds: [],
  viewFieldGroupIds: [],
  viewFilterIds: [],
  viewGroupIds: [],
  viewFilterGroupIds: [],
  navigationMenuItemIds: [],
  viewSortIds: [],
};

const frontComponent: FlatFrontComponent = {
  ...fromFrontComponentManifestToUniversalFlatFrontComponent({
    frontComponentManifest: {
      universalIdentifier: FRONT_COMPONENT_UID,
      sourceComponentPath: 'src/components/pet-card.tsx',
      builtComponentPath: 'dist/pet-card.js',
      builtComponentChecksum: 'checksum',
      componentName: 'PetCard',
    },
    applicationUniversalIdentifier: APP_UID,
    isSettingsFrontComponent: false,
    now: NOW,
  }),
  id: `${FRONT_COMPONENT_UID}-id`,
  workspaceId: WORKSPACE_ID,
  applicationId: APP_ID,
  widgetAvailability: [],
};

const buildFlatPageLayout = ({
  pageLayoutManifest,
  ...flatPageLayoutProperties
}: {
  pageLayoutManifest: PageLayoutManifest;
} & Partial<FlatPageLayout>): FlatPageLayout => ({
  ...fromPageLayoutManifestToUniversalFlatPageLayout({
    pageLayoutManifest,
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  }),
  id: `${pageLayoutManifest.universalIdentifier}-id`,
  workspaceId: WORKSPACE_ID,
  applicationId: APP_ID,
  objectMetadataId: isDefined(pageLayoutManifest.objectUniversalIdentifier)
    ? `${pageLayoutManifest.objectUniversalIdentifier}-id`
    : null,
  defaultTabToFocusOnMobileAndSidePanelId: null,
  navigationMenuItemIds: [],
  tabIds: [],
  filterIds: [],
  ...flatPageLayoutProperties,
});

const buildFlatPageLayoutTab = ({
  pageLayoutTabManifest,
  pageLayoutUniversalIdentifier,
  ...flatPageLayoutTabProperties
}: {
  pageLayoutTabManifest: PageLayoutTabManifest;
  pageLayoutUniversalIdentifier: string;
} & Partial<FlatPageLayoutTab>): FlatPageLayoutTab => ({
  ...fromPageLayoutTabManifestToUniversalFlatPageLayoutTab({
    ...getEmptyWorkspaceConversionArgumentsMock(),
    pageLayoutTabManifest: normalizePageLayoutTabManifestOrThrow({
      pageLayoutTabManifest,
      pageLayoutType: PageLayoutType.RECORD_PAGE,
    }),
    pageLayoutUniversalIdentifier,
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  }),
  id: `${pageLayoutTabManifest.universalIdentifier}-id`,
  workspaceId: WORKSPACE_ID,
  applicationId: APP_ID,
  pageLayoutId: `${pageLayoutUniversalIdentifier}-id`,
  widgetIds: [],
  ...flatPageLayoutTabProperties,
});

const buildFlatPageLayoutWidget = ({
  pageLayoutWidgetManifest,
  pageLayoutTabUniversalIdentifier,
  ...flatPageLayoutWidgetProperties
}: {
  pageLayoutWidgetManifest: PageLayoutWidgetManifest;
  pageLayoutTabUniversalIdentifier: string;
} & Partial<FlatPageLayoutWidget>): FlatPageLayoutWidget => ({
  ...fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
    ...getEmptyWorkspaceConversionArgumentsMock(),
    pageLayoutWidgetManifest: normalizePageLayoutTabManifestOrThrow({
      pageLayoutTabManifest: {
        universalIdentifier: pageLayoutTabUniversalIdentifier,
        title: 'Overview',
        position: 0,
        layoutMode:
          pageLayoutWidgetManifest.position?.layoutMode ??
          PageLayoutTabLayoutMode.VERTICAL_LIST,
        widgets: [pageLayoutWidgetManifest],
      },
      pageLayoutType: PageLayoutType.RECORD_PAGE,
    }).widgets[0],
    pageLayoutTabUniversalIdentifier,
    applicationUniversalIdentifier: APP_UID,
    now: NOW,
  }),
  id: `${pageLayoutWidgetManifest.universalIdentifier}-id`,
  workspaceId: WORKSPACE_ID,
  applicationId: APP_ID,
  pageLayoutTabId: `${pageLayoutTabUniversalIdentifier}-id`,
  objectMetadataId: null,
  configuration: { configurationType: WidgetConfigurationType.NOTES },
  overrides: null,
  ...flatPageLayoutWidgetProperties,
});

const companyPage = buildFlatPageLayout({
  pageLayoutManifest: {
    universalIdentifier: COMPANY_PAGE_UID,
    name: 'Default Company Layout',
    type: PageLayoutType.RECORD_PAGE,
  },
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  isSystemSideEffect: true,
});

const companyHomeTab = buildFlatPageLayoutTab({
  pageLayoutTabManifest: {
    universalIdentifier: COMPANY_HOME_TAB_UID,
    title: 'Home',
    position: 10,
    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  },
  pageLayoutUniversalIdentifier: COMPANY_PAGE_UID,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  isSystemSideEffect: true,
});

const allFlatEntityMaps = buildMaps({
  objects: [petObject],
  fields: [nameField],
  views: [allPetsView],
  frontComponents: [frontComponent],
  pageLayouts: [companyPage],
  pageLayoutTabs: [companyHomeTab],
});

const includingApplicationLayouts = (
  applicationAllFlatEntityMaps: AllFlatEntityMaps,
): AllFlatEntityMaps => ({
  ...allFlatEntityMaps,
  flatPageLayoutMaps: addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: Object.values(
      applicationAllFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier,
    ).filter(isDefined),
    flatEntityMaps: allFlatEntityMaps.flatPageLayoutMaps,
  }),
  flatPageLayoutTabMaps: addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: Object.values(
      applicationAllFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier,
    ).filter(isDefined),
    flatEntityMaps: allFlatEntityMaps.flatPageLayoutTabMaps,
  }),
});

const reconstruct = ({
  applicationAllFlatEntityMaps,
  exportedObjectUniversalIdentifiers = EXPORTED_OBJECT_UNIVERSAL_IDENTIFIERS,
}: {
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  exportedObjectUniversalIdentifiers?: Set<string>;
}) =>
  reconstructPageLayoutsManifest({
    applicationAllFlatEntityMaps,
    allFlatEntityMaps: includingApplicationLayouts(
      applicationAllFlatEntityMaps,
    ),
    exportedObjectUniversalIdentifiers,
  });

const PET_PAGE_MANIFEST: PageLayoutManifest = {
  universalIdentifier: PET_PAGE_UID,
  name: 'Pet page',
  type: PageLayoutType.RECORD_PAGE,
  objectUniversalIdentifier: PET_UID,
};

const ENGINE_PAGE_MANIFEST: PageLayoutManifest = {
  universalIdentifier: ENGINE_PAGE_UID,
  name: 'Default Pet Layout',
  type: PageLayoutType.RECORD_PAGE,
  objectUniversalIdentifier: PET_UID,
};

const OVERVIEW_TAB_MANIFEST: PageLayoutTabManifest = {
  universalIdentifier: OVERVIEW_TAB_UID,
  title: 'Overview',
  position: 0,
  icon: 'IconHome',
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
};

const DETAILS_TAB_MANIFEST: PageLayoutTabManifest = {
  universalIdentifier: DETAILS_TAB_UID,
  title: 'Details',
  position: 10,
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
};

const buildNotesWidgetManifest = (
  universalIdentifier: string,
): PageLayoutWidgetManifest => ({
  universalIdentifier,
  title: 'Notes',
  type: WidgetType.NOTES,
  objectUniversalIdentifier: PET_UID,
  position: { layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST, index: 0 },
  configuration: { configurationType: 'NOTES' },
});

const FIELDS_WIDGET_MANIFEST: PageLayoutWidgetManifest = {
  universalIdentifier: 'fields-widget',
  title: 'Fields',
  type: WidgetType.FIELDS,
  objectUniversalIdentifier: PET_UID,
  position: { layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST, index: 1 },
  configuration: {
    configurationType: 'FIELDS',
    viewUniversalIdentifier: ALL_PETS_VIEW_UID,
    newFieldDefaultVisibility: true,
  },
};

const withoutPosition = ({
  position: _position,
  ...pageLayoutWidgetManifest
}: PageLayoutWidgetManifest) => pageLayoutWidgetManifest;

const statusOf = (
  coverage: ReturnType<typeof reconstructPageLayoutsManifest>['coverage'],
  universalIdentifier: string,
) =>
  coverage.find((entry) => entry.universalIdentifier === universalIdentifier);

const reasonOf = (
  coverage: ReturnType<typeof reconstructPageLayoutsManifest>['coverage'],
  universalIdentifier: string,
) => statusOf(coverage, universalIdentifier)?.reason;

describe('reconstructPageLayoutsManifest', () => {
  it('prunes a widget using a private view from the application tab and preserves the workspace tab', () => {
    const widget = buildFlatPageLayoutWidget({
      pageLayoutWidgetManifest: FIELDS_WIDGET_MANIFEST,
      pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
    });
    const workspaceMaps = buildMaps({
      views: [{ ...allPetsView, isPrivate: true }],
      pageLayoutTabs: [
        {
          ...companyHomeTab,
          widgetIds: [widget.id],
          widgetUniversalIdentifiers: [widget.universalIdentifier],
        },
      ],
      pageLayoutWidgets: [widget],
    });
    const applicationMaps = getApplicationSubAllFlatEntityMaps({
      applicationIds: [APP_ID],
      fromAllFlatEntityMaps: workspaceMaps,
      privateUniversalIdentifiersByMetadataName:
        getPrivateUniversalIdentifiersByMetadataName(workspaceMaps),
    });

    expect(
      applicationMaps.flatPageLayoutWidgetMaps.byUniversalIdentifier,
    ).toEqual({});
    expect(
      applicationMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
        COMPANY_HOME_TAB_UID
      ]?.widgetUniversalIdentifiers,
    ).toEqual([]);
    expect(
      workspaceMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
        COMPANY_HOME_TAB_UID
      ]?.widgetUniversalIdentifiers,
    ).toEqual([widget.universalIdentifier]);

    const { coverage } = reconstructPageLayoutsManifest({
      applicationAllFlatEntityMaps: applicationMaps,
      allFlatEntityMaps: workspaceMaps,
      exportedObjectUniversalIdentifiers: EXPORTED_OBJECT_UNIVERSAL_IDENTIFIERS,
    });

    expect(statusOf(coverage, widget.universalIdentifier)).toBeUndefined();
  });

  it('exports a widget referencing an exported app-owned front component', () => {
    const applicationAllFlatEntityMaps = buildMaps({
      frontComponents: [frontComponent],
      pageLayoutWidgets: [
        buildFlatPageLayoutWidget({
          pageLayoutWidgetManifest: {
            ...buildNotesWidgetManifest('component-widget'),
            type: WidgetType.FRONT_COMPONENT,
            configuration: {
              configurationType: 'FRONT_COMPONENT',
              frontComponentUniversalIdentifier: FRONT_COMPONENT_UID,
            },
          },
          pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
        }),
      ],
    });
    const result = reconstructPageLayoutsManifest({
      applicationAllFlatEntityMaps,
      allFlatEntityMaps,
      exportedObjectUniversalIdentifiers: EXPORTED_OBJECT_UNIVERSAL_IDENTIFIERS,
      exportedFrontComponentUniversalIdentifiers: new Set([
        FRONT_COMPONENT_UID,
      ]),
    });
    expect(result.pageLayoutWidgets).toEqual([
      expect.objectContaining({
        universalIdentifier: 'component-widget',
        configuration: expect.objectContaining({
          frontComponentUniversalIdentifier: FRONT_COMPONENT_UID,
        }),
      }),
    ]);
    expect(result.coverage).toContainEqual(
      expect.objectContaining({
        metadataName: 'pageLayoutWidget',
        universalIdentifier: 'component-widget',
        status: 'EXPORTED',
      }),
    );
  });
  it('should nest tabs and widgets under an exported page layout, order tabs by universal identifier and let the order of vertical-list widgets carry their position', () => {
    const { pageLayouts, pageLayoutTabs, pageLayoutWidgets, coverage } =
      reconstruct({
        applicationAllFlatEntityMaps: buildMaps({
          objects: [petObject],
          pageLayouts: [
            buildFlatPageLayout({ pageLayoutManifest: PET_PAGE_MANIFEST }),
          ],
          pageLayoutTabs: [
            buildFlatPageLayoutTab({
              pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
              pageLayoutUniversalIdentifier: PET_PAGE_UID,
            }),
            buildFlatPageLayoutTab({
              pageLayoutTabManifest: DETAILS_TAB_MANIFEST,
              pageLayoutUniversalIdentifier: PET_PAGE_UID,
            }),
          ],
          pageLayoutWidgets: [
            buildFlatPageLayoutWidget({
              pageLayoutWidgetManifest:
                buildNotesWidgetManifest('notes-widget'),
              pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            }),
            buildFlatPageLayoutWidget({
              pageLayoutWidgetManifest: FIELDS_WIDGET_MANIFEST,
              pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            }),
          ],
        }),
      });

    expect(pageLayouts).toEqual([
      {
        ...PET_PAGE_MANIFEST,
        tabs: [
          DETAILS_TAB_MANIFEST,
          {
            ...OVERVIEW_TAB_MANIFEST,
            widgets: [
              withoutPosition(buildNotesWidgetManifest('notes-widget')),
              withoutPosition(FIELDS_WIDGET_MANIFEST),
            ],
          },
        ],
      },
    ]);
    expect(pageLayoutTabs).toEqual([]);
    expect(pageLayoutWidgets).toEqual([]);
    expect(coverage).toHaveLength(5);
    expect(
      coverage.every(
        ({ status }) => status === ApplicationExportCoverageStatus.EXPORTED,
      ),
    ).toBe(true);
  });

  it('should keep explicit positions when the vertical-list indices of a tab have a gap', () => {
    const lastWidgetManifest: PageLayoutWidgetManifest = {
      ...buildNotesWidgetManifest('a-last-widget'),
      position: { layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST, index: 2 },
    };

    const { pageLayouts } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayouts: [
          buildFlatPageLayout({ pageLayoutManifest: PET_PAGE_MANIFEST }),
        ],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
            pageLayoutUniversalIdentifier: PET_PAGE_UID,
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest('notes-widget'),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: lastWidgetManifest,
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
        ],
      }),
    });

    expect(pageLayouts[0].tabs?.[0].widgets).toEqual([
      lastWidgetManifest,
      buildNotesWidgetManifest('notes-widget'),
    ]);
  });

  it('should hide an engine-derived page layout, export a tab added to it standalone with its widgets, and export a widget added to an engine-derived tab standalone', () => {
    const { pageLayouts, pageLayoutTabs, pageLayoutWidgets, coverage } =
      reconstruct({
        applicationAllFlatEntityMaps: buildMaps({
          objects: [petObject],
          pageLayouts: [
            buildFlatPageLayout({
              pageLayoutManifest: ENGINE_PAGE_MANIFEST,
              isSystemSideEffect: true,
            }),
          ],
          pageLayoutTabs: [
            buildFlatPageLayoutTab({
              pageLayoutTabManifest: {
                universalIdentifier: ENGINE_TAB_UID,
                title: 'Home',
                position: 10,
                layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
              },
              pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
              isSystemSideEffect: true,
            }),
            buildFlatPageLayoutTab({
              pageLayoutTabManifest: {
                universalIdentifier: EXTRA_TAB_UID,
                title: 'Extra',
                position: 60,
                layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
              },
              pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
            }),
          ],
          pageLayoutWidgets: [
            buildFlatPageLayoutWidget({
              pageLayoutWidgetManifest:
                buildNotesWidgetManifest('extra-widget'),
              pageLayoutTabUniversalIdentifier: EXTRA_TAB_UID,
            }),
            buildFlatPageLayoutWidget({
              pageLayoutWidgetManifest: buildNotesWidgetManifest('home-widget'),
              pageLayoutTabUniversalIdentifier: ENGINE_TAB_UID,
            }),
          ],
        }),
      });

    expect(pageLayouts).toEqual([]);
    expect(pageLayoutTabs).toEqual([
      {
        universalIdentifier: EXTRA_TAB_UID,
        pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
        title: 'Extra',
        position: 60,
        layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
        widgets: [withoutPosition(buildNotesWidgetManifest('extra-widget'))],
      },
    ]);
    expect(statusOf(coverage, ENGINE_PAGE_UID)?.status).toBe(
      ApplicationExportCoverageStatus.ENGINE_DERIVED,
    );
    expect(statusOf(coverage, ENGINE_TAB_UID)?.status).toBe(
      ApplicationExportCoverageStatus.ENGINE_DERIVED,
    );
    expect(statusOf(coverage, EXTRA_TAB_UID)?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
    expect(statusOf(coverage, 'extra-widget')?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
    expect(pageLayoutWidgets).toEqual([
      {
        ...buildNotesWidgetManifest('home-widget'),
        pageLayoutTabUniversalIdentifier: ENGINE_TAB_UID,
      },
    ]);
    expect(statusOf(coverage, 'home-widget')?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
  });

  it('should export a tab on a page layout outside the application and a widget on a tab outside the application standalone, and refuse children whose parent does not exist', () => {
    const { pageLayoutTabs, pageLayoutWidgets, coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: COMPANY_TAB_UID,
              title: 'Tagline',
              position: 60,
              layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
            },
            pageLayoutUniversalIdentifier: COMPANY_PAGE_UID,
          }),
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: 'orphan-tab',
              title: 'Orphan',
              position: 70,
            },
            pageLayoutUniversalIdentifier: 'missing-page',
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest:
              buildNotesWidgetManifest('company-widget'),
            pageLayoutTabUniversalIdentifier: COMPANY_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest:
              buildNotesWidgetManifest('foreign-widget'),
            pageLayoutTabUniversalIdentifier: 'foreign-tab',
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest('home-widget'),
            pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
          }),
        ],
      }),
    });

    expect(
      pageLayoutTabs.map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual([COMPANY_TAB_UID]);
    expect(pageLayoutTabs[0].pageLayoutUniversalIdentifier).toBe(
      COMPANY_PAGE_UID,
    );
    expect(pageLayoutTabs[0].widgets).toEqual([
      withoutPosition(buildNotesWidgetManifest('company-widget')),
    ]);
    expect(statusOf(coverage, 'company-widget')?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
    expect(pageLayoutWidgets).toEqual([
      {
        ...buildNotesWidgetManifest('home-widget'),
        pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
      },
    ]);
    expect(reasonOf(coverage, 'foreign-widget')).toBe(
      'page layout widget on a page layout tab that does not exist',
    );
    expect(reasonOf(coverage, 'orphan-tab')).toBe(
      'page layout tab on a page layout that does not exist',
    );
  });

  it('should export visibility rules on standalone tabs and widgets', () => {
    const conditionalAvailability =
      buildDeviceConditionalEvaluationNode('MOBILE');
    const widgetManifest = buildNotesWidgetManifest('conditional-widget');
    const { pageLayoutTabs, pageLayoutWidgets, coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: COMPANY_TAB_UID,
              title: 'Tagline',
              position: 60,
              layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
            },
            pageLayoutUniversalIdentifier: COMPANY_PAGE_UID,
            conditionalAvailability,
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: widgetManifest,
            pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
            conditionalAvailability,
          }),
        ],
      }),
    });

    expect(pageLayoutTabs).toEqual([
      {
        universalIdentifier: COMPANY_TAB_UID,
        pageLayoutUniversalIdentifier: COMPANY_PAGE_UID,
        title: 'Tagline',
        position: 60,
        layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
        conditionalAvailability: 'device == "MOBILE"',
      },
    ]);
    expect(pageLayoutWidgets).toEqual([
      {
        ...widgetManifest,
        pageLayoutTabUniversalIdentifier: COMPANY_HOME_TAB_UID,
        conditionalAvailability: 'device == "MOBILE"',
      },
    ]);
    expect(statusOf(coverage, COMPANY_TAB_UID)?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
    expect(statusOf(coverage, widgetManifest.universalIdentifier)?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
  });

  it('should name the field a visibility rule reads, even once the field is inactive', () => {
    const petPageWithNamedPetsTab = {
      pageLayouts: [
        buildFlatPageLayout({ pageLayoutManifest: PET_PAGE_MANIFEST }),
      ],
      pageLayoutTabs: [
        buildFlatPageLayoutTab({
          pageLayoutTabManifest: {
            universalIdentifier: 'named-pets-tab',
            title: 'Named pets',
            position: 10,
            layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
          },
          pageLayoutUniversalIdentifier: PET_PAGE_UID,
          conditionalAvailability: {
            type: 'COMPARISON',
            operator: 'EQUAL',
            left: {
              type: 'FIELD',
              record: 'currentRecord',
              fieldUniversalIdentifier: NAME_FIELD_UID,
            },
            right: { type: 'LITERAL', value: 'Rex' },
          },
        }),
      ],
    };

    const { pageLayouts } = reconstructPageLayoutsManifest({
      applicationAllFlatEntityMaps: buildMaps(petPageWithNamedPetsTab),
      allFlatEntityMaps: buildMaps({
        ...petPageWithNamedPetsTab,
        objects: [{ ...petObject, fieldIds: [nameField.id] }],
        fields: [{ ...nameField, isActive: false }],
      }),
      exportedObjectUniversalIdentifiers: EXPORTED_OBJECT_UNIVERSAL_IDENTIFIERS,
    });

    expect(pageLayouts[0].tabs?.[0].conditionalAvailability).toBe(
      'currentRecord.name == "Rex"',
    );
  });

  it('should refuse an unsupported page layout together with its tab and widget', () => {
    const { pageLayouts, pageLayoutTabs, coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayouts: [
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: NAMELESS_PAGE_UID,
              name: '',
            },
          }),
        ],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
            pageLayoutUniversalIdentifier: NAMELESS_PAGE_UID,
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest:
              buildNotesWidgetManifest('nameless-widget'),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
        ],
      }),
    });

    expect(pageLayouts).toEqual([]);
    expect(pageLayoutTabs).toEqual([]);
    expect(reasonOf(coverage, NAMELESS_PAGE_UID)).toBe(
      'page layout without a name',
    );
    expect(reasonOf(coverage, OVERVIEW_TAB_UID)).toBe(
      'page layout tab of an unsupported page layout',
    );
    expect(reasonOf(coverage, 'nameless-widget')).toBe(
      'page layout widget of an unsupported page layout tab',
    );
  });

  it('should tell the page layout reasons apart', () => {
    const { coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayouts: [
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'unsupported-object-page',
            },
          }),
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'missing-object-page',
              objectUniversalIdentifier: MISSING_UID,
            },
          }),
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'engine-default-tab-page',
              objectUniversalIdentifier: undefined,
              defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
                ENGINE_TAB_UID,
            },
          }),
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'foreign-default-tab-page',
              objectUniversalIdentifier: undefined,
              defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
                OVERVIEW_TAB_UID,
            },
          }),
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'missing-default-tab-page',
              objectUniversalIdentifier: undefined,
              defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
                MISSING_UID,
            },
          }),
        ],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: ENGINE_TAB_UID,
              title: 'Home',
              position: 10,
            },
            pageLayoutUniversalIdentifier: 'engine-default-tab-page',
            isSystemSideEffect: true,
          }),
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
            pageLayoutUniversalIdentifier: PET_PAGE_UID,
          }),
        ],
      }),
      exportedObjectUniversalIdentifiers: new Set<string>(),
    });

    expect(reasonOf(coverage, 'unsupported-object-page')).toBe(
      'page layout on an unsupported object',
    );
    expect(reasonOf(coverage, 'missing-object-page')).toBe(
      'page layout on an object that does not exist',
    );
    expect(reasonOf(coverage, 'engine-default-tab-page')).toBe(
      'page layout whose default tab is not exported',
    );
    expect(reasonOf(coverage, 'foreign-default-tab-page')).toBe(
      'page layout whose default tab is not exported',
    );
    expect(reasonOf(coverage, 'missing-default-tab-page')).toBe(
      'page layout whose default tab is not exported',
    );
  });

  it('should order exported page layouts, standalone tabs and standalone widgets by universal identifier', () => {
    const { pageLayouts, pageLayoutTabs, pageLayoutWidgets } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayouts: [
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'z-page',
            },
          }),
          buildFlatPageLayout({
            pageLayoutManifest: ENGINE_PAGE_MANIFEST,
            isSystemSideEffect: true,
          }),
          buildFlatPageLayout({
            pageLayoutManifest: {
              ...PET_PAGE_MANIFEST,
              universalIdentifier: 'a-page',
            },
          }),
        ],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: 'z-tab',
              title: 'Z',
              position: 1,
            },
            pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
          }),
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: 'a-tab',
              title: 'A',
              position: 2,
            },
            pageLayoutUniversalIdentifier: COMPANY_PAGE_UID,
          }),
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: {
              universalIdentifier: ENGINE_TAB_UID,
              title: 'Home',
              position: 10,
              layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
            },
            pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
            isSystemSideEffect: true,
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest('z-widget'),
            pageLayoutTabUniversalIdentifier: ENGINE_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest('a-widget'),
            pageLayoutTabUniversalIdentifier: ENGINE_TAB_UID,
          }),
        ],
      }),
    });

    expect(
      pageLayouts.map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual(['a-page', 'z-page']);
    expect(
      pageLayoutTabs.map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual(['a-tab', 'z-tab']);
    expect(
      pageLayoutWidgets.map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual(['a-widget', 'z-widget']);
  });

  it('should refuse the widgets the manifest cannot carry', () => {
    const { coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [
          petObject,
          getFlatObjectMetadataMock({
            universalIdentifier: 'unsupported-object',
            applicationId: APP_ID,
            applicationUniversalIdentifier: APP_UID,
            nameSingular: 'toy',
            namePlural: 'toys',
          }),
        ],
        frontComponents: [frontComponent],
        pageLayouts: [
          buildFlatPageLayout({ pageLayoutManifest: PET_PAGE_MANIFEST }),
        ],
        pageLayoutTabs: [
          buildFlatPageLayoutTab({
            pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
            pageLayoutUniversalIdentifier: PET_PAGE_UID,
          }),
        ],
        pageLayoutWidgets: [
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('view-widget'),
              type: WidgetType.VIEW,
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest(
              'unpositioned-widget',
            ),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            position: null,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest(
              'unconfigured-widget',
            ),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            universalConfiguration:
              null as unknown as FlatPageLayoutWidget['universalConfiguration'],
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('grid-widget'),
              position: {
                layoutMode: PageLayoutTabLayoutMode.GRID,
                row: 0,
                column: 0,
                rowSpan: 4,
                columnSpan: 4,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest:
              buildNotesWidgetManifest('conditional-widget'),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            conditionalAvailabilityExpression: 'device === "mobile"',
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('missing-object-widget'),
              objectUniversalIdentifier: MISSING_UID,
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...FIELDS_WIDGET_MANIFEST,
              universalIdentifier: 'missing-view-widget',
              configuration: {
                configurationType: 'FIELDS',
                viewUniversalIdentifier: MISSING_UID,
                newFieldDefaultVisibility: true,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('missing-field-widget'),
              type: WidgetType.FORM_FIELD,
              configuration: {
                configurationType: 'FORM_FIELD',
                fieldMetadataId: MISSING_UID,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('chart-widget'),
              type: WidgetType.GRAPH,
              configuration: {
                configurationType: 'AGGREGATE_CHART',
                aggregateFieldMetadataUniversalIdentifier: null,
                aggregateOperation: AggregateOperations.COUNT,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('grouped-chart-widget'),
              type: WidgetType.GRAPH,
              configuration: {
                configurationType: 'PIE_CHART',
                aggregateFieldMetadataUniversalIdentifier: NAME_FIELD_UID,
                aggregateOperation: AggregateOperations.COUNT,
                groupByFieldMetadataUniversalIdentifier: NAME_FIELD_UID,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('unsupported-object-widget'),
              objectUniversalIdentifier: 'unsupported-object',
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('owned-front-component-widget'),
              type: WidgetType.FRONT_COMPONENT,
              configuration: {
                configurationType: 'FRONT_COMPONENT',
                frontComponentUniversalIdentifier: FRONT_COMPONENT_UID,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: buildNotesWidgetManifest(
              'unknown-reference-widget',
            ),
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
            universalConfiguration: {
              ...UNKNOWN_REFERENCE,
              configurationType: WidgetConfigurationType.NOTES,
            },
          }),
          buildFlatPageLayoutWidget({
            pageLayoutWidgetManifest: {
              ...buildNotesWidgetManifest('missing-front-component-widget'),
              type: WidgetType.FRONT_COMPONENT,
              configuration: {
                configurationType: 'FRONT_COMPONENT',
                frontComponentUniversalIdentifier: MISSING_UID,
              },
            },
            pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
          }),
        ],
      }),
    });

    expect(reasonOf(coverage, 'view-widget')).toBe(
      'page layout widget of the VIEW type, which the sync does not support yet',
    );
    expect(reasonOf(coverage, 'unpositioned-widget')).toBe(
      'page layout widget without a position',
    );
    expect(reasonOf(coverage, 'unconfigured-widget')).toBe(
      'page layout widget without a configuration',
    );
    expect(reasonOf(coverage, 'grid-widget')).toBe(
      'page layout widget positioned for another layout mode than its tab',
    );
    expect(reasonOf(coverage, 'conditional-widget')).toBe(
      'page layout widget with a conditional availability expression',
    );
    expect(reasonOf(coverage, 'missing-object-widget')).toBe(
      'page layout widget on an object that does not exist',
    );
    expect(reasonOf(coverage, 'missing-view-widget')).toBe(
      'page layout widget referencing a view that does not exist',
    );
    expect(reasonOf(coverage, 'missing-field-widget')).toBe(
      'page layout widget referencing a field that does not exist',
    );
    expect(reasonOf(coverage, 'chart-widget')).toBe(
      'page layout widget referencing a field that does not exist',
    );
    expect(reasonOf(coverage, 'unsupported-object-widget')).toBe(
      'page layout widget on an unsupported object',
    );
    expect(reasonOf(coverage, 'owned-front-component-widget')).toBe(
      'page layout widget referencing a front component that is not exported yet',
    );
    expect(reasonOf(coverage, 'missing-front-component-widget')).toBe(
      'page layout widget referencing a front component that does not exist',
    );
    expect(statusOf(coverage, 'grouped-chart-widget')?.status).toBe(
      ApplicationExportCoverageStatus.EXPORTED,
    );
    expect(reasonOf(coverage, 'unknown-reference-widget')).toBe(
      'page layout widget referencing metadata this export cannot resolve (workflowUniversalIdentifier)',
    );
  });

  it('should report exactly one coverage entry per input row', () => {
    const pageLayouts = [
      buildFlatPageLayout({ pageLayoutManifest: PET_PAGE_MANIFEST }),
      buildFlatPageLayout({
        pageLayoutManifest: ENGINE_PAGE_MANIFEST,
        isSystemSideEffect: true,
      }),
    ];
    const pageLayoutTabs = [
      buildFlatPageLayoutTab({
        pageLayoutTabManifest: OVERVIEW_TAB_MANIFEST,
        pageLayoutUniversalIdentifier: PET_PAGE_UID,
      }),
      buildFlatPageLayoutTab({
        pageLayoutTabManifest: {
          universalIdentifier: EXTRA_TAB_UID,
          title: 'Extra',
          position: 60,
        },
        pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
      }),
      buildFlatPageLayoutTab({
        pageLayoutTabManifest: {
          universalIdentifier: ENGINE_TAB_UID,
          title: 'Home',
          position: 10,
        },
        pageLayoutUniversalIdentifier: ENGINE_PAGE_UID,
        isSystemSideEffect: true,
      }),
    ];
    const pageLayoutWidgets = [
      buildFlatPageLayoutWidget({
        pageLayoutWidgetManifest: buildNotesWidgetManifest('nested-widget'),
        pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
      }),
      buildFlatPageLayoutWidget({
        pageLayoutWidgetManifest: buildNotesWidgetManifest('engine-widget'),
        pageLayoutTabUniversalIdentifier: ENGINE_TAB_UID,
        isSystemSideEffect: true,
      }),
      buildFlatPageLayoutWidget({
        pageLayoutWidgetManifest: buildNotesWidgetManifest(
          'unpositioned-widget',
        ),
        pageLayoutTabUniversalIdentifier: OVERVIEW_TAB_UID,
        position: null,
      }),
    ];
    const rows = [...pageLayouts, ...pageLayoutTabs, ...pageLayoutWidgets];

    const { coverage } = reconstruct({
      applicationAllFlatEntityMaps: buildMaps({
        objects: [petObject],
        pageLayouts,
        pageLayoutTabs,
        pageLayoutWidgets,
      }),
    });

    expect(coverage).toHaveLength(rows.length);
    expect(
      coverage.map(({ universalIdentifier }) => universalIdentifier).sort(),
    ).toEqual(
      rows.map(({ universalIdentifier }) => universalIdentifier).sort(),
    );
  });
});
