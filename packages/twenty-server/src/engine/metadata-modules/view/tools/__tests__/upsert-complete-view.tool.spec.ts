import { Test } from '@nestjs/testing';
import { ViewType } from 'twenty-shared/types';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { CompleteViewUpsertService } from 'src/engine/metadata-modules/view/tools/services/complete-view-upsert.service';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { UpsertCompleteViewTool } from 'src/engine/metadata-modules/view/tools/upsert-complete-view.tool';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';

const VIEW = {
  id: '20202020-0000-4000-8000-000000000008',
  name: 'Contacts',
  type: ViewType.TABLE_WIDGET,
};
const WIDGET = {
  id: '20202020-0000-4000-8000-00000000000a',
  title: 'Related contacts',
  isActive: true,
  deletedAt: null,
  overrides: null,
  configuration: {
    configurationType: WidgetConfigurationType.RECORD_TABLE,
    viewId: VIEW.id,
  },
};

describe('UpsertCompleteViewTool', () => {
  const getMaps = jest.fn();
  const upsertCompleteView = jest.fn().mockResolvedValue(VIEW);
  let tool: UpsertCompleteViewTool;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UpsertCompleteViewTool,
        {
          provide: CompleteViewUpsertService,
          useValue: { upsertCompleteView },
        },
        {
          provide: ViewAccessService,
          useValue: {
            findModifiableViewOrThrow: jest.fn().mockResolvedValue(VIEW),
          },
        },
        {
          provide: ViewToolIdentifierService,
          useValue: {
            resolveUpsertCompleteViewIdentifiersOrThrow: jest
              .fn()
              .mockResolvedValue({ existingViewId: VIEW.id }),
          },
        },
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: { getOrRecomputeManyOrAllFlatEntityMaps: getMaps },
        },
      ],
    }).compile();
    tool = module.get(UpsertCompleteViewTool);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renameView = () =>
    tool.execute({
      input: { id: VIEW.id, name: 'New name' },
      context: { workspaceId: '20202020-0000-4000-8000-000000000001' },
    });

  it.each([
    ['record table', WIDGET],
    [
      'field',
      {
        ...WIDGET,
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          viewId: VIEW.id,
        },
      },
    ],
    [
      'reactivated',
      { ...WIDGET, isActive: false, overrides: { custom: { isActive: true } } },
    ],
  ] as const)(
    'protects the view owned by a %s widget',
    async (_title, widget) => {
      getMaps.mockResolvedValue({
        flatPageLayoutWidgetMaps: { byUniversalIdentifier: { widget } },
      });

      await expect(renameView()).rejects.toThrow(
        `belongs to widget "${WIDGET.title}" (${WIDGET.id})`,
      );
      expect(upsertCompleteView).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['no widgets', {}],
    [
      'deleted widget',
      { widget: { ...WIDGET, deletedAt: '2026-01-01T00:00:00.000Z' } },
    ],
    ['inactive widget', { widget: { ...WIDGET, isActive: false } }],
    [
      'deactivated widget',
      { widget: { ...WIDGET, overrides: { custom: { isActive: false } } } },
    ],
    [
      'different view',
      {
        widget: {
          ...WIDGET,
          configuration: { ...WIDGET.configuration, viewId: 'another-view' },
        },
      },
    ],
    [
      'fields widget',
      {
        widget: {
          ...WIDGET,
          configuration: {
            ...WIDGET.configuration,
            configurationType: WidgetConfigurationType.FIELDS,
          },
        },
      },
    ],
  ] as const)(
    'allows updating an unowned view with %s',
    async (_title, byUniversalIdentifier) => {
      getMaps.mockResolvedValue({
        flatPageLayoutWidgetMaps: { byUniversalIdentifier },
      });

      await expect(renameView()).resolves.toMatchObject({ success: true });
      expect(upsertCompleteView).toHaveBeenCalledTimes(1);
    },
  );
});
