import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { CommandMenuItemRenderer } from '@/command-menu-item/display/components/CommandMenuItemRenderer';
import { CommandRunner } from '@/command-menu-item/engine-command/components/CommandRunner';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { SelectableList } from '@/ui/layout/selectable-list/components/SelectableList';
import { mockedCommandMenuItems } from '~/testing/mock-data/generated/metadata/command-menu-items/mock-command-menu-items-data';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useCreateNewRecord } from '@/object-record/hooks/useCreateNewRecord';
import { RecordCreationFormProvider } from '@/object-record/record-form/components/RecordCreationFormProvider';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { SidePanelRecordCreationFormPage } from '@/side-panel/pages/record-creation-form/components/SidePanelRecordCreationFormPage';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useStore } from 'jotai';
import { graphql, HttpResponse } from 'msw';
import { useContext, useEffect, useState } from 'react';
import {
  expect,
  fireEvent,
  fn,
  userEvent,
  waitFor,
  within,
} from 'storybook/test';
import { AppPath, OpenRecordIn, SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { ComponentDecorator } from 'twenty-ui/testing';
import { getOsControlSymbol } from 'twenty-ui/utilities';
import {
  EngineComponentKey,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetConfigurationType,
  WidgetType,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { ToastStoryContainer } from '~/testing/components/ToastStoryContainer';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const createCompanyRequest = fn();
const createPersonRequest = fn();
const searchRequest = fn();
const onRecordCreated = fn();

const LAYOUT_METADATA = {
  applicationId: '',
  isSystemSideEffect: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
};

const buildRecordFormLayout = ({
  objectMetadataItem,
  fieldNames,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldNames: string[];
}) => {
  const layoutId = `${objectMetadataItem.nameSingular}-creation-story-layout`;
  const tabId = `${objectMetadataItem.nameSingular}-creation-story-tab`;

  return {
    pageLayout: {
      ...LAYOUT_METADATA,
      id: layoutId,
      universalIdentifier: layoutId,
      name: `${objectMetadataItem.labelSingular} creation`,
      type: PageLayoutType.RECORD_FORM,
      objectMetadataId: objectMetadataItem.id,
      isFirstTabPinned: false,
      width: PageLayoutWidth.WIDE,
    },
    pageLayoutTab: {
      ...LAYOUT_METADATA,
      id: tabId,
      universalIdentifier: tabId,
      pageLayoutId: layoutId,
      title: 'Fields',
      isActive: true,
      position: 0,
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
    },
    pageLayoutWidgets: fieldNames.map((fieldName) => {
      const widgetId = `${objectMetadataItem.nameSingular}-${fieldName}-widget`;

      return {
        ...LAYOUT_METADATA,
        id: widgetId,
        universalIdentifier: widgetId,
        pageLayoutTabId: tabId,
        title: fieldName,
        isActive: true,
        type: WidgetType.FORM_FIELD,
        objectMetadataId: objectMetadataItem.id,
        configuration: {
          configurationType: WidgetConfigurationType.FORM_FIELD,
          fieldMetadataId: getMockFieldMetadataItemOrThrow({
            objectMetadataItem,
            fieldName,
          }).id,
        },
      };
    }),
  };
};

type RecordCreationFlowProps = {
  commandOrigin?: 'task' | 'no-object';
  objectNameSingular?: 'company' | 'person';
};

const RecordCreationFlow = ({
  commandOrigin,
  objectNameSingular = 'company',
}: RecordCreationFlowProps) => {
  const store = useStore();
  const { objectMetadataItem: companyObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: 'company' });
  const { objectMetadataItem: personObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: 'person' });
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const layouts = [
      buildRecordFormLayout({
        objectMetadataItem: companyObjectMetadataItem,
        fieldNames: ['name'],
      }),
      buildRecordFormLayout({
        objectMetadataItem: personObjectMetadataItem,
        fieldNames: ['jobTitle', 'company'],
      }),
    ];
    replaceDraft(
      'pageLayouts',
      layouts.map(({ pageLayout }) => pageLayout),
    );
    replaceDraft(
      'pageLayoutTabs',
      layouts.map(({ pageLayoutTab }) => pageLayoutTab),
    );
    replaceDraft(
      'pageLayoutWidgets',
      layouts.flatMap(({ pageLayoutWidgets }) => pageLayoutWidgets),
    );
    if (isDefined(commandOrigin)) {
      const template = mockedCommandMenuItems.find(
        (item) =>
          item.engineComponentKey === EngineComponentKey.CREATE_NEW_RECORD &&
          !isDefined(item.availabilityObjectMetadataId),
      );
      if (!isDefined(template)) {
        throw new Error('Creation command template is required');
      }
      replaceDraft('commandMenuItems', [template]);
      store.set(
        contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
        commandOrigin === 'task'
          ? getMockObjectMetadataItemOrThrow('task').id
          : undefined,
      );
      store.set(
        contextStoreCurrentViewIdComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
        undefined,
      );
    }
    applyChanges();
    store.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [],
    });
    store.set(currentWorkspaceMemberState.atom, (member) =>
      isDefined(member)
        ? { ...member, openRecordIn: OpenRecordIn.SIDE_PANEL }
        : member,
    );
    setIsReady(true);
  }, [
    applyChanges,
    commandOrigin,
    companyObjectMetadataItem,
    personObjectMetadataItem,
    replaceDraft,
    store,
  ]);

  return isReady ? (
    <WorkspaceRouteObjectsContext.Provider
      value={[
        {
          path: AppPath.RecordShowPage,
          handle: { workspaceSurfaces: ['main', 'side-panel'] },
        },
      ]}
    >
      <RecordCreationFormProvider>
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
        >
          {objectNameSingular === 'person' ? (
            <PersonCreationFlowContent />
          ) : (
            <RecordCreationFlowContent commandOrigin={commandOrigin} />
          )}
          <CommandRunner />
        </ContextStoreComponentInstanceContext.Provider>
      </RecordCreationFormProvider>
    </WorkspaceRouteObjectsContext.Provider>
  ) : null;
};

const CreationCommandMenu = () => {
  const { commandMenuItems } = useContext(CommandMenuContext);
  return (
    <SelectableList
      selectableListInstanceId="creation-story-menu"
      focusId="creation-story-menu"
      selectableItemIdArray={commandMenuItems.map((item) => item.id)}
    >
      {commandMenuItems.map((item) => (
        <CommandMenuItemRenderer key={item.id} item={item} />
      ))}
    </SelectableList>
  );
};

const RecordCreationFormSidePanel = () => {
  const { goBackFromSidePanel } = useSidePanelHistory();
  const currentPage = useAtomStateValue(sidePanelNavigationStackState).at(-1);
  const isOpened = useAtomStateValue(isSidePanelOpenedState);

  return (
    isOpened &&
    currentPage?.page === SidePanelPages.RecordCreationForm && (
      <SidePanelPageComponentInstanceContext.Provider
        key={currentPage.pageId}
        value={{ instanceId: currentPage.pageId }}
      >
        <Button title="Cancel" onClick={goBackFromSidePanel} />
        <SidePanelRecordCreationFormPage />
      </SidePanelPageComponentInstanceContext.Provider>
    )
  );
};

const PersonCreationFlowContent = () => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: 'person',
  });
  const { createNewRecord } = useCreateNewRecord({ objectMetadataItem });

  return (
    <>
      <Button title="Create person" onClick={() => createNewRecord()} />
      <RecordCreationFormSidePanel />
    </>
  );
};

const RecordCreationFlowContent = ({
  commandOrigin,
}: Pick<RecordCreationFlowProps, 'commandOrigin'>) => {
  const store = useStore();
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: 'company',
  });
  const { createNewRecord } = useCreateNewRecord({
    objectMetadataItem,
    buildRecordInput: () => ({ name: 'Filter default', employees: 10 }),
    onRecordCreated,
  });
  const currentPage = useAtomStateValue(sidePanelNavigationStackState).at(-1);
  const [result, setResult] = useState<ObjectRecord | null>();

  const handleCreate = async () => {
    setResult((await createNewRecord({ position: 'first' })) ?? null);
  };

  return (
    <>
      {isDefined(commandOrigin) ? (
        <CommandMenuContextProvider
          displayType="listItem"
          containerType={CommandMenuItemContainerType.CommandMenuList}
        >
          <CommandMenuComponentInstanceContext.Provider
            value={{ instanceId: 'creation-story-menu' }}
          >
            <CreationCommandMenu />
          </CommandMenuComponentInstanceContext.Provider>
        </CommandMenuContextProvider>
      ) : (
        <Button title="Create company" onClick={handleCreate} />
      )}
      {isDefined(commandOrigin) && (
        <p role="status">Opened: {currentPage?.routedLocation?.pathname}</p>
      )}
      <RecordCreationFormSidePanel />
      {result === null && <p>Creation cancelled</p>}
      {isDefined(result) && (
        <div role="status">
          Created {String(result.name)} with {String(result.employees)}{' '}
          employees
          <p>
            Stored:{' '}
            {String(
              store.get(recordStoreFamilyState.atomFamily(result.id))?.name,
            )}
          </p>
          <p>Opened: {currentPage?.routedLocation?.pathname}</p>
        </div>
      )}
    </>
  );
};

const meta = {
  title: 'Modules/SidePanel/RecordCreationFlow',
  component: RecordCreationFlow,
  decorators: [
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    ComponentDecorator,
  ],
  parameters: {
    container: { width: 420, height: 600 },
    msw: {
      handlers: [
        graphql.mutation('CreateOneCompany', ({ variables }) => {
          createCompanyRequest(variables.input);
          return HttpResponse.json({
            data: {
              createCompany: {
                ...mockedCompanyRecords[0],
                ...variables.input,
                createdBy: {
                  ...mockedCompanyRecords[0].createdBy,
                  provider: null,
                },
                updatedBy: {
                  ...mockedCompanyRecords[0].updatedBy,
                  provider: null,
                },
              },
            },
          });
        }),
        ...graphqlMocks.handlers,
      ],
    },
  },
  beforeEach: () => {
    createCompanyRequest.mockClear();
    createPersonRequest.mockClear();
    searchRequest.mockClear();
    onRecordCreated.mockClear();
  },
} satisfies Meta<typeof RecordCreationFlow>;

export default meta;
type Story = StoryObj<typeof meta>;

const submitCompany = async (canvasElement: HTMLElement, shortcut?: string) => {
  const canvas = within(canvasElement);
  await userEvent.click(
    await canvas.findByRole('button', { name: /Create company/ }),
  );
  const nameInput = await canvas.findByRole('textbox');
  await expect(nameInput).toHaveTextContent('Filter default');
  await userEvent.click(nameInput);
  await userEvent.clear(nameInput);
  await userEvent.type(nameInput, 'Acme');
  const createButton = canvas.getByTestId('record-creation-form-create-button');
  await expect(createButton).toHaveTextContent(getOsControlSymbol());
  await expect(createButton).toHaveTextContent('⏎');
  if (isDefined(shortcut)) {
    await expect(nameInput).toHaveFocus();
    await userEvent.keyboard(shortcut);
  } else {
    await userEvent.click(createButton);
  }
  await expect(await canvas.findByRole('status')).toHaveTextContent(
    'Created Acme with 10 employees',
  );
  await expect(canvas.getByRole('status')).toHaveTextContent('Stored: Acme');
  await expect(canvas.getByRole('status')).toHaveTextContent(
    'Opened: /object/company/',
  );
  await expect(createCompanyRequest).toHaveBeenCalledTimes(1);
  await expect(createCompanyRequest).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Acme', employees: 10, position: 'first' }),
  );
  await expect(onRecordCreated).toHaveBeenCalledTimes(1);
  await expect(onRecordCreated).toHaveBeenCalledWith({
    record: expect.objectContaining({ name: 'Acme', employees: 10 }),
    recordInput: expect.objectContaining({ name: 'Acme', position: 'first' }),
  });
};

export const SubmitWithButton: Story = {
  play: ({ canvasElement }) => submitCompany(canvasElement),
};

const REJECTED_COMPANY_NAME = 'Taken name';

export const RetryAfterFailedCreation: Story = {
  decorators: [
    (Story) => (
      <ToastStoryContainer>
        <Story />
      </ToastStoryContainer>
    ),
  ],
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('CreateOneCompany', ({ variables }) => {
          if (variables.input.name !== REJECTED_COMPANY_NAME) {
            return;
          }
          createCompanyRequest(variables.input);
          return HttpResponse.json({
            errors: [
              {
                message: 'Duplicate company name',
                extensions: {
                  userFriendlyMessage: 'This company name is already taken',
                },
              },
            ],
          });
        }),
        ...meta.parameters.msw.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /Create company/ }),
    );
    const nameInput = await canvas.findByRole('textbox');
    await userEvent.click(nameInput);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, REJECTED_COMPANY_NAME);
    const createButton = canvas.getByTestId(
      'record-creation-form-create-button',
    );
    await userEvent.click(createButton);

    await expect(
      await canvas.findByText('This company name is already taken'),
    ).toBeVisible();
    await waitFor(() => expect(createButton).toBeEnabled());
    await expect(nameInput).toHaveTextContent(REJECTED_COMPANY_NAME);
    await expect(onRecordCreated).not.toHaveBeenCalled();

    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Acme');
    await userEvent.click(createButton);

    await expect(
      await canvas.findByText('Created Acme with 10 employees'),
    ).toBeVisible();
    await expect(createCompanyRequest).toHaveBeenCalledTimes(2);
    await expect(onRecordCreated).toHaveBeenCalledTimes(1);
  },
};

export const Cancel: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /Create company/ }),
    );
    await userEvent.click(
      await canvas.findByRole('button', { name: /Cancel/ }),
    );
    await expect(await canvas.findByText('Creation cancelled')).toBeVisible();
    await expect(createCompanyRequest).not.toHaveBeenCalled();
    await expect(onRecordCreated).not.toHaveBeenCalled();
  },
};

const createCompanyFromCommandMenu = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(await canvas.findByText('Create Company'));
  const input = await canvas.findByRole('textbox');
  await userEvent.type(input, 'Cross-object company');
  await userEvent.click(
    canvas.getByTestId('record-creation-form-create-button'),
  );
  await waitFor(() => expect(createCompanyRequest).toHaveBeenCalledTimes(1));
  await expect(createCompanyRequest).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Cross-object company',
      position: 'first',
    }),
  );
  await waitFor(() =>
    expect(canvas.getByRole('status')).toHaveTextContent('/object/company/'),
  );
};

export const CreateCompanyFromTaskPage: Story = {
  args: { commandOrigin: 'task' },
  play: ({ canvasElement }) => createCompanyFromCommandMenu(canvasElement),
};

export const CreateCompanyWithoutObjectContext: Story = {
  args: { commandOrigin: 'no-object' },
  play: ({ canvasElement }) => createCompanyFromCommandMenu(canvasElement),
};

export const SubmitWithCommandEnter: Story = {
  play: ({ canvasElement }) =>
    submitCompany(canvasElement, '{Meta>}{Enter}{/Meta}'),
};
export const SubmitWithControlEnter: Story = {
  play: ({ canvasElement }) =>
    submitCompany(canvasElement, '{Control>}{Enter}{/Control}'),
};

export const CreateAnotherWithOptionEnter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /Create company/ }),
    );
    const nameInput = await canvas.findByRole('textbox');
    await userEvent.click(nameInput);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Acme');
    await userEvent.keyboard('{Alt>}{Enter}{/Alt}');
    await waitFor(() => expect(createCompanyRequest).toHaveBeenCalledTimes(1));
    await expect(createCompanyRequest).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Acme', position: 'first' }),
    );
    await waitFor(() =>
      expect(canvas.getByRole('textbox')).not.toHaveTextContent('Acme'),
    );
    await expect(onRecordCreated).toHaveBeenCalledWith({
      record: expect.objectContaining({ name: 'Acme' }),
      recordInput: expect.objectContaining({ name: 'Acme', position: 'first' }),
    });
    await expect(
      canvas.getByTestId('record-creation-form-create-button'),
    ).toBeVisible();
  },
};

export const IgnoreNonSubmitKeys: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: /Create company/ }),
    );
    const input = await canvas.findByRole('textbox');
    await userEvent.click(input);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Meta>}{Shift>}{Enter}{/Shift}{/Meta}');
    await userEvent.keyboard('{Control>}{Alt>}{Enter}{/Alt}{/Control}');
    fireEvent.keyDown(input, {
      key: 'Enter',
      code: 'Enter',
      metaKey: true,
      isComposing: true,
    });
    fireEvent.keyDown(input, {
      key: 'Enter',
      code: 'Enter',
      ctrlKey: true,
      keyCode: 229,
    });
    await expect(
      canvas.getByTestId('record-creation-form-create-button'),
    ).toBeVisible();
    await expect(createCompanyRequest).not.toHaveBeenCalled();
  },
};

const NEW_COMPANY_NAME = 'Acme Robotics';
const JOB_TITLE = 'Head of Operations';

const relationAddNewStory = {
  args: { objectNameSingular: 'person' },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('CreateOnePerson', ({ variables }) => {
          createPersonRequest(variables.input);
          return HttpResponse.json({
            data: {
              createPerson: { ...mockedPersonRecords[0], ...variables.input },
            },
          });
        }),
        graphql.query('Search', ({ variables }) => {
          searchRequest(variables.searchInput);
        }),
        graphql.query('FindOneCompany', ({ variables }) =>
          HttpResponse.json({
            data: {
              company: {
                ...mockedCompanyRecords[0],
                id: variables.objectRecordId,
                name: NEW_COMPANY_NAME,
              },
            },
          }),
        ),
        ...meta.parameters.msw.handlers,
      ],
    },
  },
} satisfies Story;

const openCompanyCreationFromPersonForm = async (
  canvasElement: HTMLElement,
) => {
  const canvas = within(canvasElement);
  const page = within(canvasElement.ownerDocument.body);

  await userEvent.click(
    await canvas.findByRole('button', { name: /Create person/ }),
  );

  const jobTitleInput = await canvas.findByRole('textbox');
  await userEvent.click(jobTitleInput);
  await userEvent.type(jobTitleInput, JOB_TITLE);

  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  fireEvent.change(await page.findByPlaceholderText('Search'), {
    target: { value: NEW_COMPANY_NAME },
  });
  await waitFor(() =>
    expect(searchRequest).toHaveBeenCalledWith(NEW_COMPANY_NAME),
  );
  await userEvent.click(await page.findByText('Add New'));

  await expect(await canvas.findByText('Create Company')).toBeVisible();
  await expect(await canvas.findByRole('textbox')).toHaveTextContent(
    NEW_COMPANY_NAME,
  );

  return canvas;
};

export const CreateRelationTargetAndComeBack: Story = {
  ...relationAddNewStory,
  play: async ({ canvasElement }) => {
    const canvas = await openCompanyCreationFromPersonForm(canvasElement);

    await userEvent.click(
      canvas.getByTestId('record-creation-form-create-button'),
    );

    await expect(await canvas.findByText('Create Person')).toBeVisible();
    await expect(createCompanyRequest).toHaveBeenCalledTimes(1);
    await expect(createCompanyRequest).toHaveBeenCalledWith(
      expect.objectContaining({ name: NEW_COMPANY_NAME }),
    );
    await expect(await canvas.findByRole('textbox')).toHaveTextContent(
      JOB_TITLE,
    );
    await expect(await canvas.findByText(NEW_COMPANY_NAME)).toBeVisible();

    await userEvent.click(
      canvas.getByTestId('record-creation-form-create-button'),
    );

    await waitFor(() => expect(createPersonRequest).toHaveBeenCalledTimes(1));
    await expect(createPersonRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        jobTitle: JOB_TITLE,
        companyId: createCompanyRequest.mock.calls[0][0].id,
      }),
    );
  },
};

export const LeaveRelationTargetCreation: Story = {
  ...relationAddNewStory,
  play: async ({ canvasElement }) => {
    const canvas = await openCompanyCreationFromPersonForm(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: /Cancel/ }));

    await expect(await canvas.findByText('Create Person')).toBeVisible();
    await expect(await canvas.findByRole('textbox')).toHaveTextContent(
      JOB_TITLE,
    );
    await expect(createCompanyRequest).not.toHaveBeenCalled();
    await expect(canvas.queryByText(NEW_COMPANY_NAME)).not.toBeInTheDocument();
  },
};
