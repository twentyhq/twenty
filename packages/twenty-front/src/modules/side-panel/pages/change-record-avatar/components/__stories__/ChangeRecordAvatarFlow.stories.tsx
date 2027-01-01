import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { CommandMenuItemRenderer } from '@/command-menu-item/display/components/CommandMenuItemRenderer';
import { CommandRunner } from '@/command-menu-item/engine-command/components/CommandRunner';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { getRecordFromRecordNode } from '@/object-record/cache/utils/getRecordFromRecordNode';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { SidePanelChangeRecordAvatarPage } from '@/side-panel/pages/change-record-avatar/components/SidePanelChangeRecordAvatarPage';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { SelectableList } from '@/ui/layout/selectable-list/components/SelectableList';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useStore } from 'jotai';
import { graphql, http, HttpResponse } from 'msw';
import { useContext, useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ContextStorePageType, SidePanelPages } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  CommandMenuItemAvailabilityType,
  EngineComponentKey,
  FieldMetadataType,
} from '~/generated-metadata/graphql';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';
import { mockedCommandMenuItems } from '~/testing/mock-data/generated/metadata/command-menu-items/mock-command-menu-items-data';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMMAND_MENU_INSTANCE_ID = 'change-record-avatar-story-menu';
const MAIN_CONTEXT_STORE_INSTANCE_KEY = {
  instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
};
const PERSON_AVATAR_FIELD_METADATA_ID = '20202020-6e1b-4c0d-9a51-3f7d2c8b9e10';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const personRecord = getRecordFromRecordNode({
  recordNode: mockedPersonRecords[0],
});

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

const EMPTY_PERSON_AVATAR_BY_FIELD_TYPE = {
  [FieldMetadataType.AVATAR]: EMPTY_PERSON_AVATAR,
  [FieldMetadataType.ICON]: null,
};

const changeRecordAvatarCommandMenuItem = {
  ...mockedCommandMenuItems[0],
  id: '20202020-3c1f-4b7e-8d2a-5e9f1a6c4b70',
  engineComponentKey: EngineComponentKey.CHANGE_RECORD_AVATAR,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  conditionalAvailabilityExpression:
    'numberOfSelectedRecords == 1 and not isSelectAll and not isLayoutCustomizationModeEnabled and objectPermissions.canUpdateObjectRecords and not includes(objectPermissions.uneditableFields, objectMetadataItem.imageIdentifierFieldMetadataId) and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "recordPermissions.canUpdate", false)',
  isPinned: false,
  label: 'Change avatar',
  icon: 'IconUserCircle',
  position: 1,
};

const updatePersonAvatar = fn();
const completeFileUpload = fn();

const createFileUploadGate = () => {
  const gate = { open: () => {}, isOpen: Promise.resolve() };

  gate.isOpen = new Promise<void>((resolve) => {
    gate.open = resolve;
  });

  return gate;
};

const heldFileUpload = { gate: createFileUploadGate() };

const FILE_UPLOAD_URL = 'https://upload.example.com/uploaded-file-id';

const ChangeRecordAvatarCommandMenu = () => {
  const { commandMenuItems } = useContext(CommandMenuContext);

  return (
    <SelectableList
      selectableListInstanceId={COMMAND_MENU_INSTANCE_ID}
      focusId={COMMAND_MENU_INSTANCE_ID}
      selectableItemIdArray={commandMenuItems.map((item) => item.id)}
    >
      {commandMenuItems.map((item) => (
        <CommandMenuItemRenderer key={item.id} item={item} />
      ))}
    </SelectableList>
  );
};

const ChangeRecordAvatarSidePanel = () => {
  const currentPage = useAtomStateValue(sidePanelNavigationStackState).at(-1);
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);

  return (
    isSidePanelOpened &&
    currentPage?.page === SidePanelPages.ChangeRecordAvatar && (
      <SidePanelPageComponentInstanceContext.Provider
        key={currentPage.pageId}
        value={{ instanceId: currentPage.pageId }}
      >
        <SidePanelChangeRecordAvatarPage />
      </SidePanelPageComponentInstanceContext.Provider>
    )
  );
};

type ChangeRecordAvatarFlowProps = {
  isCommandScopedToSelectedRecordObject: boolean;
  isAvatarInRecordStore: boolean;
  avatarFieldType: FieldMetadataType.AVATAR | FieldMetadataType.ICON;
};

type ChangeRecordAvatarFlowSetupEffectProps = ChangeRecordAvatarFlowProps & {
  onSetupDone: () => void;
};

const ChangeRecordAvatarFlowSetupEffect = ({
  isCommandScopedToSelectedRecordObject,
  isAvatarInRecordStore,
  avatarFieldType,
  onSetupDone,
}: ChangeRecordAvatarFlowSetupEffectProps) => {
  const store = useStore();
  const { addToDraft, replaceDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

  useEffect(() => {
    addToDraft({
      key: 'fieldMetadataItems',
      items: [{ ...personAvatarFieldMetadataItem, type: avatarFieldType }],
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
    replaceDraft('commandMenuItems', [
      {
        ...changeRecordAvatarCommandMenuItem,
        availabilityObjectMetadataId: isCommandScopedToSelectedRecordObject
          ? personObjectMetadataItem.id
          : companyObjectMetadataItem.id,
      },
    ]);
    applyChanges();
    store.set(recordStoreFamilyState.atomFamily(personRecord.id), {
      ...personRecord,
      ...(isAvatarInRecordStore
        ? { mark: EMPTY_PERSON_AVATAR_BY_FIELD_TYPE[avatarFieldType] }
        : {}),
    });
    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
        MAIN_CONTEXT_STORE_INSTANCE_KEY,
      ),
      personObjectMetadataItem.id,
    );
    store.set(
      contextStoreCurrentPageTypeComponentState.atomFamily(
        MAIN_CONTEXT_STORE_INSTANCE_KEY,
      ),
      ContextStorePageType.Record,
    );
    store.set(
      contextStoreTargetedRecordsRuleComponentState.atomFamily(
        MAIN_CONTEXT_STORE_INSTANCE_KEY,
      ),
      { mode: 'selection', selectedRecordIds: [personRecord.id] },
    );
    store.set(
      contextStoreNumberOfSelectedRecordsComponentState.atomFamily(
        MAIN_CONTEXT_STORE_INSTANCE_KEY,
      ),
      1,
    );
    onSetupDone();
  }, [
    addToDraft,
    applyChanges,
    avatarFieldType,
    isAvatarInRecordStore,
    isCommandScopedToSelectedRecordObject,
    onSetupDone,
    replaceDraft,
    store,
  ]);

  return null;
};

const ChangeRecordAvatarFlow = ({
  isCommandScopedToSelectedRecordObject,
  isAvatarInRecordStore,
  avatarFieldType,
}: ChangeRecordAvatarFlowProps) => {
  const [isReady, setIsReady] = useState(false);

  if (!isReady) {
    return (
      <ChangeRecordAvatarFlowSetupEffect
        isCommandScopedToSelectedRecordObject={
          isCommandScopedToSelectedRecordObject
        }
        isAvatarInRecordStore={isAvatarInRecordStore}
        avatarFieldType={avatarFieldType}
        onSetupDone={() => setIsReady(true)}
      />
    );
  }

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
    >
      <CommandMenuContextProvider
        displayType="listItem"
        containerType={CommandMenuItemContainerType.CommandMenuList}
      >
        <CommandMenuComponentInstanceContext.Provider
          value={{ instanceId: COMMAND_MENU_INSTANCE_ID }}
        >
          <ChangeRecordAvatarCommandMenu />
        </CommandMenuComponentInstanceContext.Provider>
      </CommandMenuContextProvider>
      <p role="status">Commands loaded</p>
      <ChangeRecordAvatarSidePanel />
      <CommandRunner />
    </ContextStoreComponentInstanceContext.Provider>
  );
};

const updatePersonAvatarHandler = graphql.mutation(
  'UpdateOnePerson',
  ({ variables }) => {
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
  },
);

const updatePersonIconHandler = graphql.mutation(
  'UpdateOnePerson',
  ({ variables }) => {
    const { mark } = variables.input;

    updatePersonAvatar(mark);

    return HttpResponse.json({
      data: {
        updatePerson: {
          ...mockedPersonRecords[0],
          mark: isFieldValueEmpty({
            fieldDefinition: { type: FieldMetadataType.ICON },
            fieldValue: mark,
          })
            ? null
            : { __typename: 'IconObject', ...mark },
        },
      },
    });
  },
);

const createFileUploadHandler = graphql.mutation('CreateFileUpload', () =>
  HttpResponse.json({
    data: {
      createFileUpload: {
        __typename: 'FileUploadTarget',
        fileId: 'uploaded-file-id',
        uploadUrl: FILE_UPLOAD_URL,
        contentType: 'image/png',
      },
    },
  }),
);

const completeFileUploadHandler = graphql.mutation('CompleteFileUpload', () => {
  completeFileUpload();

  return HttpResponse.json({
    data: {
      completeFileUpload: {
        __typename: 'FileWithSignedUrl',
        id: 'uploaded-file-id',
        path: 'files/logo.png',
        size: 4,
        createdAt: '2026-12-22T00:00:00.000Z',
        url: 'https://example.com/logo.png',
      },
    },
  });
});

const dropImageOnDropZone = async (body: ReturnType<typeof within>) => {
  const droppedImages = new DataTransfer();
  droppedImages.items.add(
    new File(['logo'], 'logo.png', { type: 'image/png' }),
  );

  // fireEvent.drop swaps the DataTransfer for an empty one in a real browser
  (await body.findByText('Drop an image here')).dispatchEvent(
    new DragEvent('drop', {
      bubbles: true,
      cancelable: true,
      dataTransfer: droppedImages,
    }),
  );
};

const findPersonWithSavedAvatarHandler = graphql.query('FindManyPeople', () =>
  HttpResponse.json({
    data: {
      people: {
        __typename: 'PersonConnection',
        edges: [
          {
            __typename: 'PersonEdge',
            node: {
              __typename: 'Person',
              id: personRecord.id,
              mark: { ...EMPTY_PERSON_AVATAR, iconName: 'IconRocket' },
            },
            cursor: '',
          },
        ],
        pageInfo: {
          __typename: 'PageInfo',
          hasNextPage: false,
          hasPreviousPage: false,
          startCursor: null,
          endCursor: null,
        },
      },
    },
  }),
);

const meta = {
  title: 'Modules/SidePanel/ChangeRecordAvatarFlow',
  component: ChangeRecordAvatarFlow,
  decorators: [
    ObjectMetadataItemsDecorator,
    IconsProviderDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    ComponentDecorator,
  ],
  args: {
    isCommandScopedToSelectedRecordObject: true,
    isAvatarInRecordStore: true,
    avatarFieldType: FieldMetadataType.AVATAR,
  },
  parameters: {
    container: { width: 420, height: 600 },
    msw: {
      handlers: [updatePersonAvatarHandler, ...graphqlMocks.handlers],
    },
  },
  beforeEach: () => {
    updatePersonAvatar.mockClear();
    completeFileUpload.mockClear();
  },
} satisfies Meta<typeof ChangeRecordAvatarFlow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PicksAnIconFromTheCommand: Story = {
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));

    await userEvent.type(
      await body.findByRole('searchbox', { name: 'Search icon' }),
      'Rocket',
    );
    await userEvent.click(
      await body.findByRole('button', { name: 'Icon Rocket' }),
    );

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith(
        expect.objectContaining({ iconName: 'IconRocket', emoji: null }),
      ),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(body.getByRole('button', { name: 'Icon Rocket' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
    expect(body.queryByRole('dialog')).not.toBeInTheDocument();
  },
};

export const PicksAnIconOnAnIconField: Story = {
  args: { avatarFieldType: FieldMetadataType.ICON },
  parameters: {
    msw: {
      handlers: [updatePersonIconHandler, ...graphqlMocks.handlers],
    },
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));

    await userEvent.type(
      await body.findByRole('searchbox', { name: 'Search icon' }),
      'Rocket',
    );
    await userEvent.click(
      await body.findByRole('button', { name: 'Icon Rocket' }),
    );

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith({
        iconName: 'IconRocket',
        iconColor: null,
        emoji: null,
        backgroundColor: null,
        files: null,
      }),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(body.getByRole('button', { name: 'Icon Rocket' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  },
};

export const HoldsColorsUntilAnIconIsPickedOnAnIconField: Story = {
  args: { avatarFieldType: FieldMetadataType.ICON },
  parameters: {
    msw: {
      handlers: [updatePersonIconHandler, ...graphqlMocks.handlers],
    },
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));

    await userEvent.click(
      await body.findByRole('button', { name: 'Icon color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Blue' }));
    await userEvent.click(
      body.getByRole('button', { name: 'Background color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Sky' }));

    await userEvent.click(body.getByRole('button', { name: 'Icon color' }));
    const heldIconColorOption = await body.findByRole('option', {
      name: 'Blue',
    });
    expect(heldIconColorOption).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(heldIconColorOption);
    expect(updatePersonAvatar).not.toHaveBeenCalled();

    await userEvent.type(
      await body.findByRole('searchbox', { name: 'Search icon' }),
      'Rocket',
    );
    await userEvent.click(
      await body.findByRole('button', { name: 'Icon Rocket' }),
    );

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith({
        iconName: 'IconRocket',
        iconColor: 'blue',
        emoji: null,
        backgroundColor: 'sky',
        files: null,
      }),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(1);
  },
};

export const DropsAnImage: Story = {
  parameters: {
    msw: {
      handlers: [
        createFileUploadHandler,
        http.put(
          FILE_UPLOAD_URL,
          () => new HttpResponse(null, { status: 200 }),
        ),
        completeFileUploadHandler,
        updatePersonAvatarHandler,
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));
    await userEvent.click(await body.findByRole('radio', { name: 'Image' }));

    await dropImageOnDropZone(body);

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith(
        expect.objectContaining({
          iconName: null,
          files: [{ fileId: 'uploaded-file-id', label: 'logo.png' }],
        }),
      ),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(1);
  },
};

export const IgnoresAnUploadReplacedByALaterIcon: Story = {
  parameters: {
    msw: {
      handlers: [
        createFileUploadHandler,
        http.put(FILE_UPLOAD_URL, async () => {
          await heldFileUpload.gate.isOpen;

          return new HttpResponse(null, { status: 200 });
        }),
        completeFileUploadHandler,
        updatePersonAvatarHandler,
        ...graphqlMocks.handlers,
      ],
    },
  },
  beforeEach: () => {
    heldFileUpload.gate = createFileUploadGate();
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));
    await userEvent.click(await body.findByRole('radio', { name: 'Image' }));
    await dropImageOnDropZone(body);
    await body.findByRole('button', { name: 'Uploading...' });

    await userEvent.click(body.getByRole('radio', { name: 'Icon' }));
    await userEvent.click(body.getByRole('radio', { name: 'Image' }));
    expect(
      await body.findByRole('button', { name: 'Uploading...' }),
    ).toBeDisabled();

    await userEvent.click(body.getByRole('radio', { name: 'Icon' }));
    await userEvent.type(
      await body.findByRole('searchbox', { name: 'Search icon' }),
      'Rocket',
    );
    await userEvent.click(
      await body.findByRole('button', { name: 'Icon Rocket' }),
    );
    await waitFor(() => expect(updatePersonAvatar).toHaveBeenCalledTimes(1));

    heldFileUpload.gate.open();
    await waitFor(() => expect(completeFileUpload).toHaveBeenCalled());

    await userEvent.click(
      await body.findByRole('button', { name: 'Icon color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Blue' }));

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenLastCalledWith(
        expect.objectContaining({ iconName: 'IconRocket', iconColor: 'blue' }),
      ),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(2);
  },
};

export const KeepsTheSavedIconWhenChangingItsColor: Story = {
  args: { isAvatarInRecordStore: false },
  parameters: {
    msw: {
      handlers: [
        findPersonWithSavedAvatarHandler,
        updatePersonAvatarHandler,
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText('Change avatar'));
    await userEvent.click(
      await body.findByRole('button', { name: 'Icon color' }),
    );
    await userEvent.click(await body.findByRole('option', { name: 'Blue' }));

    await waitFor(() =>
      expect(updatePersonAvatar).toHaveBeenCalledWith(
        expect.objectContaining({ iconName: 'IconRocket', iconColor: 'blue' }),
      ),
    );
    expect(updatePersonAvatar).toHaveBeenCalledTimes(1);
  },
};

export const HiddenOnAnotherObject: Story = {
  args: { isCommandScopedToSelectedRecordObject: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByRole('status');

    expect(canvas.queryByText('Change avatar')).not.toBeInTheDocument();
  },
};
