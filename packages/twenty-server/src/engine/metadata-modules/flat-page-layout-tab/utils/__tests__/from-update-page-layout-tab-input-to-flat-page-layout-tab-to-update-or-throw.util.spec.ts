import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { PageLayoutTabLayoutMode } from 'twenty-shared/types';

import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { fromUpdatePageLayoutTabInputToFlatPageLayoutTabToUpdateOrThrow } from 'src/engine/metadata-modules/flat-page-layout-tab/utils/from-update-page-layout-tab-input-to-flat-page-layout-tab-to-update-or-throw.util';
import { type UpdatePageLayoutTabInput } from 'src/engine/metadata-modules/page-layout-tab/dtos/inputs/update-page-layout-tab.input';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-aaaa-4aaa-8aaa-000000000001';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-bbbb-4bbb-8bbb-000000000002';
const TAB_ID = '20202020-cccc-4ccc-8ccc-000000000003';

const DEVICE_IS_MOBILE = buildDeviceConditionalEvaluationNode('MOBILE');

const buildTab = (
  overrides: Partial<FlatPageLayoutTab>,
): FlatPageLayoutTab => ({
  id: TAB_ID,
  universalIdentifier: TAB_ID,
  applicationId: 'application-id',
  applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  title: 'Overview',
  position: 0,
  pageLayoutId: 'page-layout-id',
  pageLayoutUniversalIdentifier: 'page-layout-universal-identifier',
  widgetIds: [],
  widgetUniversalIdentifiers: [],
  isActive: true,
  isSystemSideEffect: false,
  icon: null,
  layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
  conditionalAvailability: null,
  overrides: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  ...overrides,
});

const updateTab = ({
  existingTab,
  update,
}: {
  existingTab: FlatPageLayoutTab;
  update: UpdatePageLayoutTabInput;
}) =>
  fromUpdatePageLayoutTabInputToFlatPageLayoutTabToUpdateOrThrow({
    updatePageLayoutTabInput: { id: TAB_ID, update },
    flatPageLayoutTabMaps: {
      byUniversalIdentifier: { [TAB_ID]: existingTab },
      universalIdentifierById: { [TAB_ID]: TAB_ID },
      universalIdentifiersByApplicationId: {},
    },
    callerApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  });

describe('fromUpdatePageLayoutTabInputToFlatPageLayoutTabToUpdateOrThrow', () => {
  describe('conditionalAvailability', () => {
    it('stores the tree on a tab the workspace owns', () => {
      const updatedTab = updateTab({
        existingTab: buildTab({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        }),
        update: { conditionalAvailability: DEVICE_IS_MOBILE },
      });

      expect(updatedTab.conditionalAvailability).toEqual(DEVICE_IS_MOBILE);
      expect(updatedTab.overrides).toBeNull();
    });

    it('clears the stored tree when the update sends null', () => {
      const updatedTab = updateTab({
        existingTab: buildTab({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          conditionalAvailability: DEVICE_IS_MOBILE,
        }),
        update: { conditionalAvailability: null },
      });

      expect(updatedTab.conditionalAvailability).toBeNull();
    });

    it('keeps the stored tree when the update leaves it out', () => {
      const updatedTab = updateTab({
        existingTab: buildTab({
          applicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          conditionalAvailability: DEVICE_IS_MOBILE,
        }),
        update: { title: 'Renamed' },
      });

      expect(updatedTab.title).toBe('Renamed');
      expect(updatedTab.conditionalAvailability).toEqual(DEVICE_IS_MOBILE);
    });

    it('stores the tree of a tab another application owns as a workspace override', () => {
      const updatedTab = updateTab({
        existingTab: buildTab({}),
        update: { conditionalAvailability: DEVICE_IS_MOBILE },
      });

      expect(updatedTab.conditionalAvailability).toBeNull();
      expect(updatedTab.overrides).toEqual({
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          conditionalAvailability: DEVICE_IS_MOBILE,
        },
      });
    });
  });
});
