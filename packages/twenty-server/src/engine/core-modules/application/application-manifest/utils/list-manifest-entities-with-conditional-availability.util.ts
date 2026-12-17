import {
  type Manifest,
  type PageLayoutTabManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

const listTabAndWidgets = ({
  pageLayoutTab,
  pageLayoutUniversalIdentifier,
}: {
  pageLayoutTab: PageLayoutTabManifest;
  pageLayoutUniversalIdentifier?: string;
}) => [
  {
    metadataName: 'pageLayoutTab' as const,
    entityManifest: pageLayoutTab,
    label: pageLayoutTab.title,
    parentUniversalIdentifier: pageLayoutUniversalIdentifier,
  },
  ...(pageLayoutTab.widgets ?? []).map((pageLayoutWidget) => ({
    metadataName: 'pageLayoutWidget' as const,
    entityManifest: pageLayoutWidget,
    label: pageLayoutWidget.title,
    parentUniversalIdentifier: pageLayoutTab.universalIdentifier,
  })),
];

export const listManifestEntitiesWithConditionalAvailability = (
  manifest: Partial<
    Pick<
      Manifest,
      | 'navigationMenuItems'
      | 'pageLayouts'
      | 'pageLayoutTabs'
      | 'pageLayoutWidgets'
      | 'viewFields'
      | 'views'
    >
  >,
) =>
  [
    ...(manifest.navigationMenuItems ?? []).map((navigationMenuItem) => ({
      metadataName: 'navigationMenuItem' as const,
      entityManifest: navigationMenuItem,
      label: navigationMenuItem.name,
      parentUniversalIdentifier: undefined,
    })),
    ...(manifest.views ?? []).flatMap((view) =>
      (view.fields ?? []).map((viewField) => ({
        metadataName: 'viewField' as const,
        entityManifest: viewField,
        label: viewField.label,
        parentUniversalIdentifier: view.universalIdentifier,
      })),
    ),
    ...(manifest.viewFields ?? []).map((viewField) => ({
      metadataName: 'viewField' as const,
      entityManifest: viewField,
      label: viewField.label,
      parentUniversalIdentifier: viewField.viewUniversalIdentifier,
    })),
    ...(manifest.pageLayouts ?? []).flatMap((pageLayout) =>
      (pageLayout.tabs ?? []).flatMap((pageLayoutTab) =>
        listTabAndWidgets({
          pageLayoutTab,
          pageLayoutUniversalIdentifier: pageLayout.universalIdentifier,
        }),
      ),
    ),
    ...(manifest.pageLayoutTabs ?? []).flatMap((pageLayoutTab) =>
      listTabAndWidgets({
        pageLayoutTab,
        pageLayoutUniversalIdentifier:
          pageLayoutTab.pageLayoutUniversalIdentifier,
      }),
    ),
    ...(manifest.pageLayoutWidgets ?? []).map((pageLayoutWidget) => ({
      metadataName: 'pageLayoutWidget' as const,
      entityManifest: pageLayoutWidget,
      label: pageLayoutWidget.title,
      parentUniversalIdentifier:
        pageLayoutWidget.pageLayoutTabUniversalIdentifier,
    })),
  ].filter(({ entityManifest }) =>
    isDefined(entityManifest.conditionalAvailability),
  );
