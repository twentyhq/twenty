import {
  getSystemPageLayoutTabUniversalIdentifier,
  getSystemPageLayoutWidgetUniversalIdentifier,
  getSystemRecordPageLayoutUniversalIdentifier,
} from 'twenty-shared/application';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { PageLayoutType, PageLayoutWidth } from 'twenty-shared/types';
import {
  TAB_PROPS,
  WIDGET_PROPS,
} from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-page-layout-tabs.template';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';

const DEFAULT_RECORD_PAGE_TAB_DEFINITIONS = [
  {
    key: 'home',
    widgetKey: 'fields',
    widgetConfigurationType: WidgetConfigurationType.FIELDS,
  },
  {
    key: 'timeline',
    widgetKey: 'timeline',
    widgetConfigurationType: WidgetConfigurationType.TIMELINE,
  },
  {
    key: 'tasks',
    widgetKey: 'tasks',
    widgetConfigurationType: WidgetConfigurationType.TASKS,
  },
  {
    key: 'notes',
    widgetKey: 'notes',
    widgetConfigurationType: WidgetConfigurationType.NOTES,
  },
  {
    key: 'files',
    widgetKey: 'files',
    widgetConfigurationType: WidgetConfigurationType.FILES,
  },
] as const satisfies readonly {
  key: keyof typeof TAB_PROPS;
  widgetKey: keyof typeof WIDGET_PROPS;
  widgetConfigurationType: WidgetConfigurationType;
}[];

export const computeSystemRecordPageLayoutToCreate = ({
  objectMetadata,
  applicationUniversalIdentifier,
  recordPageFieldsViewUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
  objectMetadata: Pick<
    UniversalFlatObjectMetadata,
    'universalIdentifier' | 'labelSingular'
  >;
  recordPageFieldsViewUniversalIdentifier: string;
}): {
  pageLayouts: UniversalFlatPageLayout[];
  pageLayoutTabs: UniversalFlatPageLayoutTab[];
  pageLayoutWidgets: UniversalFlatPageLayoutWidget[];
} => {
  const now = new Date().toISOString();
  const pageLayoutUniversalIdentifier =
    getSystemRecordPageLayoutUniversalIdentifier({
      objectMetadataApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      objectUniversalIdentifier: objectMetadata.universalIdentifier,
    });

  const pageLayoutTabs: UniversalFlatPageLayoutTab[] = [];
  const pageLayoutWidgets: UniversalFlatPageLayoutWidget[] = [];

  for (const {
    key,
    widgetKey,
    widgetConfigurationType,
  } of DEFAULT_RECORD_PAGE_TAB_DEFINITIONS) {
    const tabProps = TAB_PROPS[key];
    const widgetProps = WIDGET_PROPS[widgetKey];
    const tabUniversalIdentifier = getSystemPageLayoutTabUniversalIdentifier({
      objectMetadataApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      pageLayoutUniversalIdentifier,
      title: tabProps.title,
    });
    const widgetUniversalIdentifier =
      getSystemPageLayoutWidgetUniversalIdentifier({
        objectMetadataApplicationUniversalIdentifier:
          applicationUniversalIdentifier,
        pageLayoutTabUniversalIdentifier: tabUniversalIdentifier,
        title: widgetProps.title,
      });

    pageLayoutTabs.push({
      universalIdentifier: tabUniversalIdentifier,
      applicationUniversalIdentifier,
      title: tabProps.title,
      position: tabProps.position,
      pageLayoutUniversalIdentifier,
      widgetUniversalIdentifiers: [widgetUniversalIdentifier],
      isActive: true,
      isSystemSideEffect: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      icon: tabProps.icon,
      layoutMode: tabProps.layoutMode,
      conditionalAvailability: null,
      overrides: null,
    });

    const universalConfiguration: UniversalFlatPageLayoutWidget['universalConfiguration'] =
      widgetConfigurationType === WidgetConfigurationType.FIELDS
        ? {
            configurationType: WidgetConfigurationType.FIELDS,
            viewUniversalIdentifier: recordPageFieldsViewUniversalIdentifier,
            newFieldDefaultVisibility: true,
          }
        : { configurationType: widgetConfigurationType };

    pageLayoutWidgets.push({
      universalIdentifier: widgetUniversalIdentifier,
      applicationUniversalIdentifier,
      pageLayoutTabUniversalIdentifier: tabUniversalIdentifier,
      title: widgetProps.title,
      type: widgetProps.type,
      position: widgetProps.position,
      universalConfiguration,
      objectMetadataUniversalIdentifier: objectMetadata.universalIdentifier,
      isActive: true,
      isSystemSideEffect: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      conditionalDisplay: null,
      conditionalAvailabilityExpression: null,
      conditionalAvailability: null,
      universalOverrides: null,
    });
  }

  const pageLayout: UniversalFlatPageLayout = {
    universalIdentifier: pageLayoutUniversalIdentifier,
    applicationUniversalIdentifier,
    name: `Default ${objectMetadata.labelSingular} Layout`,
    type: PageLayoutType.RECORD_PAGE,
    objectMetadataUniversalIdentifier: objectMetadata.universalIdentifier,
    navigationMenuItemUniversalIdentifiers: [],
    tabUniversalIdentifiers: pageLayoutTabs.map(
      (tab) => tab.universalIdentifier,
    ),
    filterUniversalIdentifiers: [],
    isSystemSideEffect: true,
    isFirstTabPinned: true,
    width: PageLayoutWidth.WIDE,
    isPrivate: false,
    createdByUserWorkspaceId: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier: null,
  };

  return { pageLayouts: [pageLayout], pageLayoutTabs, pageLayoutWidgets };
};
