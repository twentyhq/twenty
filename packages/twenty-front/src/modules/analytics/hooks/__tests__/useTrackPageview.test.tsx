import { gql } from '@apollo/client';
import { type MockedResponse } from '@apollo/client/testing';
import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import {
  ANALYTICS_COOKIE_NAME,
  useTrackPageview,
} from '@/analytics/hooks/useTrackPageview';
import { AnalyticsType } from '~/generated-metadata/graphql';

Object.defineProperty(document, 'cookie', {
  writable: true,
  value: `${ANALYTICS_COOKIE_NAME}=exampleId`,
});

const mocks: MockedResponse[] = [
  {
    request: {
      query: gql`
        mutation TrackAnalytics(
          $type: AnalyticsType!
          $name: String
          $properties: JSON
        ) {
          trackAnalytics(type: $type, name: $name, properties: $properties) {
            success
          }
        }
      `,
      variables: {
        type: AnalyticsType.PAGEVIEW,
        name: 'Example',
        properties: { pathname: '/example/path', sessionId: 'exampleId' },
      },
    },
    result: jest.fn(() => ({
      data: { trackAnalytics: { success: true } },
    })),
  },
];

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MockedProvider mocks={mocks}>{children}</MockedProvider>
);

describe('useTrackPageview', () => {
  it('should track the page view with the session of the visitor', async () => {
    const { result } = renderHook(() => useTrackPageview(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current({
        name: 'Example',
        properties: { pathname: '/example/path' },
      });
    });

    await waitFor(() => {
      expect(mocks[0].result).toHaveBeenCalled();
    });
  });
});
