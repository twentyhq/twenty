import 'jest-fetch-mock';

import { act, renderHook } from '@testing-library/react';
import { type ReactNode, createContext, useContext } from 'react';
import {
  createMemoryRouter,
  createPath,
  RouterProvider,
} from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';

import { AppNavigatorProvider } from '@/app/components/AppNavigatorProvider';
import { SplitViewCommandScope } from '@/command-menu-item/engine-command/components/SplitViewCommandScope';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { useNavigateToAdjacentRecord } from '@/object-record/record-show/hooks/useNavigateToAdjacentRecord';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel: jest.fn() }),
}));

const CommandSubjectContext = createContext<ReactNode>(null);

const CommandLayout = () => (
  <SplitViewCommandScope pane="second">
    {useContext(CommandSubjectContext)}
  </SplitViewCommandScope>
);

it('paginates in the command’s pane and opens a pending creation after that pane closes', async () => {
  const person = getMockObjectMetadataItemOrThrow('person');
  const router = createMemoryRouter(
    [{ element: <CommandLayout />, children: [{ path: '*', element: null }] }],
    {
      initialEntries: [
        '/objects/companies/split/object/person/one?viewId=accounts&split.query.viewId=team&split.urlFragment=files#details',
      ],
    },
  );
  const { result } = renderHook(
    () => ({
      navigateToAdjacentRecord: useNavigateToAdjacentRecord('person'),
      openRecord: useOpenRecord(person),
    }),
    {
      wrapper: ({ children }) => (
        <CommandSubjectContext.Provider value={children}>
          <AppNavigatorProvider router={router}>
            <RouterProvider router={router} />
          </AppNavigatorProvider>
        </CommandSubjectContext.Provider>
      ),
    },
  );

  const { openRecord: openCreatedRecord, navigateToAdjacentRecord } =
    result.current;
  await act(() => navigateToAdjacentRecord('two'));
  expect(createPath(router.state.location)).toBe(
    '/objects/companies/split/object/person/two?viewId=accounts&split.query.viewId=team&split.urlFragment=files#details',
  );

  await act(() => router.navigate('/objects/tasks'));
  await act(() =>
    openCreatedRecord({
      recordId: 'created',
      openRecordIn: OpenRecordIn.RECORD_PAGE,
    }),
  );
  expect(createPath(router.state.location)).toBe('/object/person/created');
});
