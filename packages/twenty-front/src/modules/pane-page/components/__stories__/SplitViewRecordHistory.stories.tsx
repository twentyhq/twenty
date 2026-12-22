import { HelmetProvider } from '@dr.pogodin/react-helmet';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useLayoutEffect, useState } from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  useParams,
} from 'react-router-dom';
import {
  expect,
  fireEvent,
  fn,
  spyOn,
  userEvent,
  waitFor,
  within,
} from 'storybook/test';
import { Button } from 'twenty-ui/primitives/input';
import { AppPath, OpenRecordIn } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  isDefined,
  uncapitalize,
} from 'twenty-shared/utils';

import { AppNavigatorProvider } from '@/app/components/AppNavigatorProvider';
import { WorkspaceRouteObjectsProvider } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { RecordChip } from '@/object-record/components/RecordChip';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { RecordShowPageHeader } from '@/object-record/record-show/components/RecordShowPageHeader';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getSplitViewRecordHistoryMocks } from '@/pane-page/components/__stories__/getSplitViewRecordHistoryMocks';
import { PanePageHistoryEffect } from '@/pane-page/components/PanePageHistoryEffect';
import { Panes } from '@/pane-page/components/Panes';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { RecordIndexPage } from '~/pages/object-record/RecordIndexPage';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';

const onFindManyCompanies = fn();
const allCompaniesView = mockedViews.find(
  (view) => view.name === 'All Companies',
);
assertIsDefinedOrThrow(allCompaniesView);
const COMPANY_TABLE_SCROLL_TOP = 80;
const COMPANY_TABLE_SCROLL_LEFT = 40;
const SPLIT_VIEW_HEIGHT = 320;
const FILTERED_COMPANIES_PATH = `/objects/companies?viewId=${allCompaniesView.id}&sort[name]=ASC&filter[name][CONTAINS]=House`;

const RELATED_RECORD_BY_SOURCE_OBJECT_NAME: Record<string, ObjectRecord> = {
  company: {
    __typename: 'Person',
    id: 'jane',
    name: { firstName: 'Jane', lastName: 'Doe' },
  },
  person: { __typename: 'Opportunity', id: 'deal', name: 'Deal' },
  opportunity: { __typename: 'Task', id: 'task', title: 'Follow up' },
};

const RecordPageWithRelatedRecordLink = () => {
  const { objectNameSingular, objectRecordId } = useParams();
  assertIsDefinedOrThrow(objectNameSingular);
  assertIsDefinedOrThrow(objectRecordId);
  const relatedRecord =
    RELATED_RECORD_BY_SOURCE_OBJECT_NAME[objectNameSingular];

  return (
    <RecordComponentInstanceContextsWrapper
      componentInstanceId={objectRecordId}
    >
      <PageCardLayout
        header={
          <RecordShowPageHeader
            titleMode="record-title"
            objectNameSingular={objectNameSingular}
            objectRecordId={objectRecordId}
          />
        }
      >
        {isDefined(relatedRecord) && (
          <RecordChip
            triggerEvent="CLICK"
            objectNameSingular={uncapitalize(relatedRecord.__typename)}
            record={relatedRecord}
          />
        )}
      </PageCardLayout>
    </RecordComponentInstanceContextsWrapper>
  );
};

const routeObjects = [
  { path: AppPath.RecordIndexPage, element: <RecordIndexPage /> },
  {
    path: AppPath.RecordShowPage,
    element: <RecordPageWithRelatedRecordLink />,
  },
];

const InitializeSplitViewRecordsEffect = () => {
  useLayoutEffect(() => {
    setTestViewsInMetadataStore(jotaiStore, [
      {
        ...allCompaniesView,
        viewFields: allCompaniesView.viewFields.map((field) => ({
          ...field,
          isActive: true,
        })),
      },
    ]);
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      openRecordIn: OpenRecordIn.SPLIT_VIEW,
    });
    for (const record of [
      mockedCompanyRecords[0],
      ...Object.values(RELATED_RECORD_BY_SOURCE_OBJECT_NAME),
    ]) {
      jotaiStore.set(recordStoreFamilyState.atomFamily(record.id), record);
    }
  }, []);

  return null;
};

const SplitViewRecordHistory = ({
  initialPath = FILTERED_COMPANIES_PATH,
}: {
  initialPath?: string;
}) => {
  const [router] = useState(() =>
    createMemoryRouter(
      [
        {
          element: (
            <WorkspaceRouteObjectsProvider routeObjects={routeObjects} />
          ),
          children: [{ path: '*', element: <Panes /> }],
        },
      ],
      { initialEntries: [initialPath] },
    ),
  );

  return (
    <HelmetProvider>
      <AppNavigatorProvider router={router}>
        <InitializeSplitViewRecordsEffect />
        <PanePageHistoryEffect router={router} routeObjects={routeObjects} />
        <Button onClick={() => void router.navigate(-1)}>Back</Button>
        <Button onClick={() => void router.navigate(1)}>Forward</Button>
        <div style={{ display: 'flex', height: SPLIT_VIEW_HEIGHT }}>
          <RouterProvider router={router} useTransitions={false} />
        </div>
      </AppNavigatorProvider>
    </HelmetProvider>
  );
};

const meta: Meta<typeof SplitViewRecordHistory> = {
  title: 'Modules/PanePage/SplitViewRecordHistory',
  component: SplitViewRecordHistory,
  decorators: [
    IconsProviderDecorator,
    ToastDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    msw: getSplitViewRecordHistoryMocks({
      relatedPerson: RELATED_RECORD_BY_SOURCE_OBJECT_NAME.company,
      onFindManyCompanies,
    }),
  },
};

export default meta;

export const RelatedRecords: StoryObj<typeof SplitViewRecordHistory> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const navigateHistory = async ({
      name,
      shouldAnimate,
    }: {
      name: string;
      shouldAnimate: boolean;
    }) => {
      const button = canvas.getByRole('button', { name });

      if (!canAnimateSplitView(jotaiStore)) {
        await userEvent.click(button);
        return;
      }

      const startViewTransition = spyOn(document, 'startViewTransition');

      try {
        await userEvent.click(button);
        await expect(startViewTransition).toHaveBeenCalledTimes(
          shouldAnimate ? 1 : 0,
        );
      } finally {
        startViewTransition.mockRestore();
      }
    };

    const companyRowLink = await canvas.findByText(
      mockedCompanyRecords[0].name,
      {},
      { timeout: 3000 },
    );
    await userEvent.click(companyRowLink);
    const janeRecordLink = await canvas.findByRole('link', {
      name: 'Jane Doe',
    });
    const getCompanyTableScrollWrapper = () =>
      canvasElement.querySelector(
        '[id^="scroll-wrapper-record-table-scroll-"]',
      );
    const companyTableScrollWrapper = getCompanyTableScrollWrapper();
    assertIsDefinedOrThrow(companyTableScrollWrapper);
    companyTableScrollWrapper.scrollTo({
      top: COMPANY_TABLE_SCROLL_TOP,
      left: COMPANY_TABLE_SCROLL_LEFT,
    });
    fireEvent.scroll(companyTableScrollWrapper);
    await waitFor(() => {
      expect(companyTableScrollWrapper.scrollTop).toBe(
        COMPANY_TABLE_SCROLL_TOP,
      );
      expect(companyTableScrollWrapper.scrollLeft).toBe(
        COMPANY_TABLE_SCROLL_LEFT,
      );
    });
    await userEvent.click(janeRecordLink);
    await userEvent.click(await canvas.findByRole('link', { name: 'Deal' }));
    await canvas.findByRole('link', { name: 'Follow up' });
    await expect(
      canvas.getByText(mockedCompanyRecords[0].name),
    ).toBeInTheDocument();
    await navigateHistory({ name: 'Back', shouldAnimate: false });
    await canvas.findByRole('link', { name: 'Deal' });
    await navigateHistory({ name: 'Forward', shouldAnimate: false });
    await canvas.findByRole('link', { name: 'Follow up' });
    onFindManyCompanies.mockClear();
    await navigateHistory({ name: 'Close split view', shouldAnimate: true });
    await canvas.findByText('All Companies');
    await canvas.findByRole('separator', { name: 'Resize split view' });
    await waitFor(() =>
      expect(onFindManyCompanies).toHaveBeenCalledWith(
        expect.objectContaining({
          filter: { name: { ilike: '%House%' } },
          orderBy: expect.arrayContaining([{ name: 'AscNullsLast' }]),
        }),
      ),
    );
    await waitFor(() => {
      const restoredTable = getCompanyTableScrollWrapper();

      expect(restoredTable?.scrollTop).toBe(COMPANY_TABLE_SCROLL_TOP);
      expect(restoredTable?.scrollLeft).toBe(COMPANY_TABLE_SCROLL_LEFT);
    });
    await navigateHistory({ name: 'Close split view', shouldAnimate: true });
    await waitFor(() =>
      expect(
        canvas.queryByRole('link', { name: 'Jane Doe' }),
      ).not.toBeInTheDocument(),
    );
    await expect(getCompanyTableScrollWrapper()?.scrollTop).toBe(
      COMPANY_TABLE_SCROLL_TOP,
    );
    await navigateHistory({ name: 'Forward', shouldAnimate: true });
    await canvas.findByRole('link', { name: 'Jane Doe' });
    await canvas.findByRole('separator', { name: 'Resize split view' });
    await expect(getCompanyTableScrollWrapper()?.scrollTop).toBe(
      COMPANY_TABLE_SCROLL_TOP,
    );
    await navigateHistory({ name: 'Back', shouldAnimate: true });
    await waitFor(() =>
      expect(
        canvas.queryByRole('separator', { name: 'Resize split view' }),
      ).not.toBeInTheDocument(),
    );
  },
};

export const DirectSplitLink: StoryObj<typeof SplitViewRecordHistory> = {
  args: {
    initialPath: `/object/company/${mockedCompanyRecords[0].id}/split/object/person/jane`,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Close split view' }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Close split view' }),
      ).not.toBeInTheDocument(),
    );
    await expect(
      await canvas.findByText(mockedCompanyRecords[0].name),
    ).toBeInTheDocument();
  },
};

export const OpenSecondPaneInFullPage: StoryObj<typeof SplitViewRecordHistory> =
  {
    args: {
      initialPath: `/object/company/${mockedCompanyRecords[0].id}/split/object/person/jane`,
    },
    play: async ({ canvasElement }) => {
      const canvas = within(canvasElement);
      await userEvent.click(
        await canvas.findByRole('button', { name: 'Open in full page' }),
      );
      await waitFor(() =>
        expect(
          canvas.queryByRole('link', { name: 'Jane Doe' }),
        ).not.toBeInTheDocument(),
      );
      await expect(
        await canvas.findByRole('link', { name: 'Deal' }),
      ).toBeInTheDocument();
      await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
      await canvas.findByRole('button', { name: 'Close split view' });
    },
  };
