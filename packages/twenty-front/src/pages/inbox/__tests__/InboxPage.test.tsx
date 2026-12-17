import { render, screen } from '@testing-library/react';
import {
  createPath,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { InboxPage } from '~/pages/inbox/InboxPage';

jest.mock('@/workspace/hooks/useIsFeatureEnabled');
jest.mock('@/ai-chat/instance/components/AiChatNewThreadPageContent', () => ({
  AiChatNewThreadPageContent: () => 'New chat',
}));

const THREAD_ID = '11111111-1111-4111-8111-111111111111';
const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const Destination = () => createPath(useLocation());

describe('InboxPage', () => {
  it.each([
    ['/inbox?viewId=personal#top', '/objects/inboxThreads?viewId=personal#top'],
    [`/inbox/${THREAD_ID}`, `/object/inboxThread/${THREAD_ID}`],
    [
      `/inbox/${THREAD_ID}?viewId=mentions`,
      `/objects/inboxThreads/split/object/inboxThread/${THREAD_ID}?viewId=mentions`,
    ],
    ['/inbox/new', 'New chat'],
  ])('opens %s at the expected destination', (path, expected) => {
    jest.mocked(useIsFeatureEnabled).mockReturnValue(true);

    render(
      <WorkspaceRouteObjectsContext.Provider value={routeObjects}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={AppPath.AiChatInbox} element={<InboxPage />} />
            <Route path="*" element={<Destination />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceRouteObjectsContext.Provider>,
    );

    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});
