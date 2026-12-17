import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useCreateNewRecord } from '@/object-record/hooks/useCreateNewRecord';
import { RecordCreationFormProvider } from '@/object-record/record-form/components/RecordCreationFormProvider';
import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { SidePanelRecordCreationFormPage } from '@/side-panel/pages/record-creation-form/components/SidePanelRecordCreationFormPage';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useStore } from 'jotai';
import { graphql, HttpResponse } from 'msw';
import { useEffect } from 'react';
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
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  PageLayoutWidth,
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';

const createCompanyRequest = fn();
const createPersonRequest = fn();
const searchRequest = fn();
const NEW_COMPANY_NAME = 'Acme Robotics';
const JOB_TITLE = 'Head of Operations';

const LAYOUT_METADATA = {
  applicationId: '',
  isSystemSideEffect: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  deletedAt: null,
};

const buildRecordFormLayout = ({
  objectMetadataItem,
  fieldMetadataItems,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular' | 'labelSingular'
  >;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'name'>[];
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
    pageLayoutWidgets: fieldMetadataItems.map((fieldMetadataItem) => ({
      ...LAYOUT_METADATA,
      id: `${objectMetadataItem.nameSingular}-${fieldMetadataItem.name}-widget`,
      universalIdentifier: `${objectMetadataItem.nameSingular}-${fieldMetadataItem.name}-widget`,
      pageLayoutTabId: tabId,
      title: fieldMetadataItem.name,
      isActive: true,
      type: WidgetType.FORM_FIELD,
      objectMetadataId: objectMetadataItem.id,
      configuration: {
        configurationType: WidgetConfigurationType.FORM_FIELD,
        fieldMetadataId: fieldMetadataItem.id,
      },
    })),
  };
};

const RecordCreationRelationAddNewFlowSetupEffect = () => {
  const store = useStore();
  const { objectMetadataItem: personObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: 'person' });
  const { objectMetadataItem: companyObjectMetadataItem } =
    useObjectMetadataItem({ objectNameSingular: 'company' });
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();

  useEffect(() => {
    const layouts = [
      buildRecordFormLayout({
        objectMetadataItem: personObjectMetadataItem,
        fieldMetadataItems: ['jobTitle', 'company'].map((fieldName) =>
          getMockFieldMetadataItemOrThrow({
            objectMetadataItem: personObjectMetadataItem,
            fieldName,
          }),
        ),
      }),
      buildRecordFormLayout({
        objectMetadataItem: companyObjectMetadataItem,
        fieldMetadataItems: [
          getMockFieldMetadataItemOrThrow({
            objectMetadataItem: companyObjectMetadataItem,
            fieldName: 'name',
          }),
        ],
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
  }, [
    applyChanges,
    companyObjectMetadataItem,
    personObjectMetadataItem,
    replaceDraft,
    store,
  ]);

  return null;
};

const RecordCreationRelationAddNewFlow = () => (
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
        <RecordCreationRelationAddNewFlowSetupEffect />
        <RecordCreationRelationAddNewFlowContent />
      </ContextStoreComponentInstanceContext.Provider>
    </RecordCreationFormProvider>
  </WorkspaceRouteObjectsContext.Provider>
);

const RecordCreationRelationAddNewFlowContent = () => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: 'person',
  });
  const { createNewRecord } = useCreateNewRecord({ objectMetadataItem });
  const { goBackFromSidePanel } = useSidePanelHistory();
  const stack = useAtomStateValue(sidePanelNavigationStackState);
  const isOpened = useAtomStateValue(isSidePanelOpenedState);
  const currentPage = stack.at(-1);

  return (
    <>
      <Button title="Create person" onClick={() => createNewRecord()} />
      {isOpened && currentPage?.page === SidePanelPages.RecordCreationForm && (
        <SidePanelPageComponentInstanceContext.Provider
          key={currentPage.pageId}
          value={{ instanceId: currentPage.pageId }}
        >
          <Button title="Back" onClick={goBackFromSidePanel} />
          <SidePanelRecordCreationFormPage />
        </SidePanelPageComponentInstanceContext.Provider>
      )}
    </>
  );
};

const meta = {
  title: 'Modules/SidePanel/RecordCreationRelationAddNewFlow',
  component: RecordCreationRelationAddNewFlow,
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
              },
            },
          });
        }),
        graphql.mutation('CreateOnePerson', ({ variables }) => {
          createPersonRequest(variables.input);

          return HttpResponse.json({
            data: {
              createPerson: {
                ...mockedPersonRecords[0],
                ...variables.input,
              },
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
        ...graphqlMocks.handlers,
      ],
    },
  },
  beforeEach: () => {
    createCompanyRequest.mockClear();
    createPersonRequest.mockClear();
    searchRequest.mockClear();
  },
} satisfies Meta<typeof RecordCreationRelationAddNewFlow>;

export default meta;
type Story = StoryObj<typeof meta>;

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
  play: async ({ canvasElement }) => {
    const canvas = await openCompanyCreationFromPersonForm(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: /Back/ }));

    await expect(await canvas.findByText('Create Person')).toBeVisible();
    await expect(await canvas.findByRole('textbox')).toHaveTextContent(
      JOB_TITLE,
    );
    await expect(createCompanyRequest).not.toHaveBeenCalled();
    await expect(canvas.queryByText(NEW_COMPANY_NAME)).not.toBeInTheDocument();
  },
};
