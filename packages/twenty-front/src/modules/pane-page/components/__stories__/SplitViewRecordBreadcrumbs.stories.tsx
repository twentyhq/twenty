import { HelmetProvider } from '@dr.pogodin/react-helmet';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { useLayoutEffect, useState } from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  useParams,
} from 'react-router-dom';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from 'twenty-ui/primitives/input';
import { Text } from 'twenty-ui/primitives/typography';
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
import { PanePageHistoryEffect } from '@/pane-page/components/PanePageHistoryEffect';
import { Panes } from '@/pane-page/components/Panes';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const COMPANY = mockedCompanyRecords[0];
const SPLIT_VIEW_HEIGHT = 320;
const OBJECT_NAME_SINGULAR_WITH_HIDDEN_RECORD_IDENTIFIER_BAR = 'opportunity';

const RELATED_RECORD_BY_SOURCE_OBJECT_NAME: Record<string, ObjectRecord> = {
  company: {
    __typename: 'Person',
    id: 'jane',
    name: { firstName: 'Jane', lastName: 'Doe' },
  },
  person: { __typename: 'Opportunity', id: 'deal', name: 'Deal' },
  opportunity: { __typename: 'Task', id: 'task', title: 'Follow up' },
  task: { __typename: 'Note', id: 'note', title: 'Meeting notes' },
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
            objectNameSingular={objectNameSingular}
            objectRecordId={objectRecordId}
            isRecordIdentifierBarHidden={
              objectNameSingular ===
              OBJECT_NAME_SINGULAR_WITH_HIDDEN_RECORD_IDENTIFIER_BAR
            }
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
  {
    path: AppPath.RecordIndexPage,
    element: <Text>People</Text>,
  },
  {
    path: AppPath.RecordShowPage,
    element: <RecordPageWithRelatedRecordLink />,
  },
];

const InitializeSplitViewRecordsEffect = () => {
  useLayoutEffect(() => {
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      openRecordIn: OpenRecordIn.SPLIT_VIEW,
    });
    for (const record of [
      COMPANY,
      ...Object.values(RELATED_RECORD_BY_SOURCE_OBJECT_NAME),
    ]) {
      jotaiStore.set(recordStoreFamilyState.atomFamily(record.id), record);
    }
  }, []);

  return null;
};

type SplitViewRecordBreadcrumbsProps = {
  initialPath?: string;
};

const SplitViewRecordBreadcrumbs = ({
  initialPath = `/object/company/${COMPANY.id}`,
}: SplitViewRecordBreadcrumbsProps) => {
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

const meta: Meta<typeof SplitViewRecordBreadcrumbs> = {
  title: 'Modules/PanePage/SplitViewRecordBreadcrumbs',
  component: SplitViewRecordBreadcrumbs,
  decorators: [
    IconsProviderDecorator,
    ToastDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    msw: {
      handlers: [
        graphql.query('MyConnectedAccounts', () =>
          HttpResponse.json({ data: { myConnectedAccounts: [] } }),
        ),
        graphql.query('MyMessageChannels', () =>
          HttpResponse.json({ data: { myMessageChannels: [] } }),
        ),
        graphql.query('MyCalendarChannels', () =>
          HttpResponse.json({ data: { myCalendarChannels: [] } }),
        ),
        graphql.query('FindOneCompany', () =>
          HttpResponse.json({ data: { company: COMPANY } }),
        ),
        graphql.query('FindOnePerson', () =>
          HttpResponse.json({
            data: { person: RELATED_RECORD_BY_SOURCE_OBJECT_NAME.company },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;

export const ResizeAcrossNavigation: StoryObj<
  typeof SplitViewRecordBreadcrumbs
> = {
  args: { initialPath: `/objects/people/split/object/company/${COMPANY.id}` },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const getDivider = () =>
      canvas.getByRole('separator', { name: 'Resize split view' });
    const expectFirstPaneWidth = (width: string) =>
      waitFor(() =>
        expect(getDivider().previousElementSibling).toHaveStyle({ width }),
      );

    await canvas.findByText('People');
    await waitFor(() =>
      expect(
        Number(getDivider().getAttribute('aria-valuemax')),
      ).toBeGreaterThanOrEqual(340),
    );
    getDivider().focus();
    await userEvent.keyboard('{Home}{ArrowRight}');
    await expectFirstPaneWidth('330px');

    await userEvent.click(
      await canvas.findByRole('link', { name: 'Jane Doe' }),
    );
    await canvas.findByRole('link', { name: 'Deal' });
    await expectFirstPaneWidth('330px');
    getDivider().focus();
    await userEvent.keyboard('{ArrowRight}');
    await expectFirstPaneWidth('340px');

    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await canvas.findByText('People');
    await expectFirstPaneWidth('340px');
    await userEvent.click(canvas.getByRole('button', { name: 'Forward' }));
    await canvas.findByRole('link', { name: 'Deal' });
    await expectFirstPaneWidth('340px');
  },
};

export const RelatedRecords: StoryObj<typeof SplitViewRecordBreadcrumbs> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const getBreadcrumb = () =>
      canvas.getByRole('navigation', { name: 'Breadcrumb' });
    const expectBreadcrumb = async (currentRecord: string) =>
      waitFor(() => {
        const breadcrumb = within(getBreadcrumb());
        const firstLink = breadcrumb.getByRole('link', { name: 'Jane Doe' });
        const title = breadcrumb.getByText(currentRecord);

        expect(firstLink.getBoundingClientRect().width).toBeGreaterThan(0);
        expect(title).toBeVisible();
        expect(title.closest('[aria-current="page"]')).toBeInTheDocument();
        expect(breadcrumb.getAllByRole('link')).toHaveLength(1);
      });

    const openHistory = async () => {
      await userEvent.click(
        within(getBreadcrumb()).getByRole('button', {
          name: 'Navigation history',
        }),
      );

      return within(
        await body.findByRole('menu', { name: 'Navigation history' }),
      );
    };

    await userEvent.click(
      await canvas.findByRole('link', { name: 'Jane Doe' }),
    );
    await userEvent.click(await canvas.findByRole('link', { name: 'Deal' }));
    await expectBreadcrumb('Deal');
    await expect(within(getBreadcrumb()).getByText('D')).toBeVisible();
    await expect(
      within(getBreadcrumb()).queryByRole('button', {
        name: 'Navigation history',
      }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      await canvas.findByRole('link', { name: 'Follow up' }),
    );
    await expectBreadcrumb('Follow up');
    await expect(
      within(getBreadcrumb()).queryByText('F'),
    ).not.toBeInTheDocument();
    await userEvent.click(
      await canvas.findByRole('link', { name: 'Meeting notes' }),
    );
    await expectBreadcrumb('Meeting notes');
    await expect(canvas.getByText(COMPANY.name)).toBeInTheDocument();

    const history = await openHistory();
    const historyItems = history.getAllByRole('menuitem');
    await expect(historyItems).toHaveLength(2);
    const [deal, followUp] = historyItems;
    await expect(deal).toHaveAccessibleName('Deal');
    await expect(followUp).toHaveAccessibleName('Follow up');
    await waitFor(() => {
      expect(within(deal).getByText('D')).toBeVisible();
      expect(within(followUp).getByText('F')).toBeVisible();
    });
    await userEvent.click(followUp);
    await expectBreadcrumb('Follow up');
    await waitFor(() =>
      expect(
        body.queryByRole('menu', { name: 'Navigation history' }),
      ).not.toBeInTheDocument(),
    );
    const previousHistory = await openHistory();
    await userEvent.click(
      previousHistory.getByRole('menuitem', { name: 'Deal' }),
    );
    await expectBreadcrumb('Deal');
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await canvas.findByRole('link', { name: 'Deal' });
    await userEvent.click(canvas.getByRole('button', { name: 'Forward' }));
    await expectBreadcrumb('Deal');
    await userEvent.click(canvas.getByRole('button', { name: 'Forward' }));
    await expectBreadcrumb('Follow up');

    await userEvent.click(
      within(getBreadcrumb()).getByRole('link', { name: 'Jane Doe' }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('navigation', { name: 'Breadcrumb' }),
      ).not.toBeInTheDocument(),
    );
    await expect(
      canvas.getByRole('link', { name: 'Deal' }),
    ).toBeInTheDocument();
    await expect(canvas.getByText(COMPANY.name)).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Close split view' }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Close split view' }),
      ).not.toBeInTheDocument(),
    );
    await expect(canvas.getByText(COMPANY.name)).toBeInTheDocument();
  },
};
