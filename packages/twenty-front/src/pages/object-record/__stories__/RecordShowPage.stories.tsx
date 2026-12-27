import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { useEffect } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { getRecordFromRecordNode } from '@/object-record/cache/utils/getRecordFromRecordNode';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  FieldMetadataType,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetConfigurationType,
  WidgetType,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

import { RecordShowPage } from '~/pages/object-record/RecordShowPage';

const flatPersonRecords = mockedPersonRecords.map((record) =>
  getRecordFromRecordNode({ recordNode: record }),
);

const personRecord = flatPersonRecords[0];

const PAGE_LAYOUT_ID = 'person-record-layout';
const PAGE_LAYOUT_TAB_ID = 'person-record-tab';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');

const personPageLayout = {
  __typename: 'PageLayout' as const,
  id: PAGE_LAYOUT_ID,
  name: 'Person',
  type: PageLayoutType.RECORD_PAGE,
  isFirstTabPinned: true,
  width: PageLayoutWidth.WIDE,
  objectMetadataId: personObjectMetadataItem.id,
  isSystemSideEffect: false,
  applicationId: '',
  universalIdentifier: PAGE_LAYOUT_ID,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
};

const personPageLayoutTab = {
  __typename: 'PageLayoutTab' as const,
  id: PAGE_LAYOUT_TAB_ID,
  pageLayoutId: PAGE_LAYOUT_ID,
  title: 'Home',
  position: 0,
  isActive: true,
  isSystemSideEffect: false,
  layoutMode: PageLayoutTabLayoutMode.GRID,
  applicationId: '',
  universalIdentifier: PAGE_LAYOUT_TAB_ID,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
};

const personFieldsWidget = {
  __typename: 'PageLayoutWidget' as const,
  id: 'person-fields-widget',
  pageLayoutTabId: PAGE_LAYOUT_TAB_ID,
  type: WidgetType.FIELDS,
  title: 'Fields',
  objectMetadataId: personObjectMetadataItem.id,
  isActive: true,
  isSystemSideEffect: false,
  applicationId: '',
  universalIdentifier: 'person-fields-widget',
  gridPosition: {
    __typename: 'GridPosition' as const,
    row: 0,
    column: 0,
    rowSpan: 12,
    columnSpan: 12,
  },
  configuration: {
    __typename: 'FieldsConfiguration' as const,
    configurationType: WidgetConfigurationType.FIELDS,
  },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
};

// The minimal metadata mocks ship no page layouts, so this seeds one holding the fields widget.
const SeedPersonPageLayoutEffect = () => {
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();
  const isMinimalMetadataReady = useAtomStateValue(isMinimalMetadataReadyState);

  useEffect(() => {
    if (!isMinimalMetadataReady) {
      return;
    }

    replaceDraft('pageLayouts', [personPageLayout], 'mocked');
    replaceDraft('pageLayoutTabs', [personPageLayoutTab], 'mocked');
    replaceDraft('pageLayoutWidgets', [personFieldsWidget], 'mocked');
    applyChanges();
  }, [isMinimalMetadataReady, replaceDraft, applyChanges]);

  return null;
};

const PERSON_AVATAR_FIELD_METADATA_ID = '20202020-6e1b-4c0d-9a51-3f7d2c8b9e10';

const personAvatarFieldMetadataItem = {
  ...getMockFieldMetadataItemOrThrow({
    objectMetadataItem: personObjectMetadataItem,
    fieldName: 'jobTitle',
  }),
  id: PERSON_AVATAR_FIELD_METADATA_ID,
  universalIdentifier: PERSON_AVATAR_FIELD_METADATA_ID,
  objectMetadataId: personObjectMetadataItem.id,
  type: FieldMetadataType.AVATAR,
  name: 'mark',
  label: 'Mark',
  icon: 'IconUserCircle',
};

const {
  fields: _fields,
  readableFields: _readableFields,
  updatableFields: _updatableFields,
  indexMetadatas: _indexMetadatas,
  ...personFlatObjectMetadataItem
} = personObjectMetadataItem;

const EMPTY_PERSON_AVATAR = {
  __typename: 'Avatar' as const,
  iconName: null,
  iconColor: null,
  emoji: null,
  backgroundColor: null,
  files: [],
};

const updatePersonAvatar = fn();

const SeedPersonAvatarImageIdentifierEffect = () => {
  const { addToDraft, applyChanges } = useUpdateMetadataStoreDraft();
  const isMinimalMetadataReady = useAtomStateValue(isMinimalMetadataReadyState);

  useEffect(() => {
    if (!isMinimalMetadataReady) {
      return;
    }

    addToDraft({
      key: 'fieldMetadataItems',
      items: [personAvatarFieldMetadataItem],
    });
    addToDraft({
      key: 'objectMetadataItems',
      items: [
        {
          ...personFlatObjectMetadataItem,
          imageIdentifierFieldMetadataId: PERSON_AVATAR_FIELD_METADATA_ID,
        },
      ],
    });
    applyChanges();
  }, [isMinimalMetadataReady, addToDraft, applyChanges]);

  return null;
};

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/ObjectRecord/RecordShowPage',
  component: RecordShowPage,
  decorators: [
    (Story) => (
      <>
        <SeedPersonPageLayoutEffect />
        <Story />
      </>
    ),
    PageDecorator,
  ],
  args: {
    routePath: '/object/:objectNameSingular/:objectRecordId',
    routeParams: {
      ':objectNameSingular': 'person',
      ':objectRecordId': personRecord.id,
    },
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyPeople', () => {
          return HttpResponse.json({
            data: {
              people: generateMockRecordConnection({
                objectNameSingular: 'person',
                records: flatPersonRecords,
              }),
            },
          });
        }),
        graphql.query('FindOnePerson', () => {
          return HttpResponse.json({
            data: {
              person: mockedPersonRecords[0],
            },
          });
        }),
        graphql.query('FindOneworkspaceMember', () => {
          return HttpResponse.json({
            data: {
              workspaceMember: mockedWorkspaceMemberData,
            },
          });
        }),
        graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;

export type Story = StoryObj<typeof RecordShowPage>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('jeffery.griffin@example.com', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument();
    expect(
      await canvas.findByText('Embryologist, clinical'),
    ).toBeInTheDocument();
  },
};

export const OpensNewRecordTitle: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('jeffery.griffin@example.com', undefined, {
      timeout: 5000,
    });

    jotaiStore.set(newRecordTitleCellToOpenState.atom, {
      recordId: personRecord.id,
      fieldName: 'name',
    });

    expect(await canvas.findByDisplayValue('Jeffery')).toBeVisible();
    expect(jotaiStore.get(newRecordTitleCellToOpenState.atom)).toBeNull();
  },
};

export const PicksAvatarFromHeader: Story = {
  decorators: [
    (Story) => (
      <>
        <SeedPersonAvatarImageIdentifierEffect />
        <Story />
      </>
    ),
  ],
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyPeople', () => {
          return HttpResponse.json({
            data: {
              people: generateMockRecordConnection({
                objectNameSingular: 'person',
                records: flatPersonRecords.map((record) => ({
                  ...record,
                  mark: EMPTY_PERSON_AVATAR,
                })),
              }),
            },
          });
        }),
        graphql.query('FindOnePerson', () => {
          return HttpResponse.json({
            data: {
              person: { ...mockedPersonRecords[0], mark: EMPTY_PERSON_AVATAR },
            },
          });
        }),
        graphql.mutation('UpdateOnePerson', ({ variables }) => {
          updatePersonAvatar(variables.input.mark);

          return HttpResponse.json({
            data: {
              updatePerson: {
                ...mockedPersonRecords[0],
                mark: {
                  ...EMPTY_PERSON_AVATAR,
                  iconName: variables.input.mark.iconName,
                },
              },
            },
          });
        }),
        graphql.query('FindOneworkspaceMember', () => {
          return HttpResponse.json({
            data: {
              workspaceMember: mockedWorkspaceMemberData,
            },
          });
        }),
        graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await body.findByRole(
        'button',
        { name: 'Change avatar' },
        { timeout: 5000 },
      ),
    );

    const popup = await body.findByRole('dialog', { name: 'Avatar' });

    await userEvent.type(
      within(popup).getByRole('searchbox', { name: 'Search icon' }),
      'Rocket',
    );
    await userEvent.click(
      await within(popup).findByRole('option', { name: 'Icon Rocket' }),
    );

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith(
        expect.objectContaining({ iconName: 'IconRocket', emoji: null }),
      ),
    );
    await waitFor(() =>
      expect(body.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
};
