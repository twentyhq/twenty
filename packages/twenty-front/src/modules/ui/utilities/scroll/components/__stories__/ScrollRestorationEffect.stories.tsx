import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { ScrollRestorationEffect } from '@/ui/utilities/scroll/components/ScrollRestorationEffect';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';

const SCROLL_WRAPPER_ID = 'settings-scroll-restoration-story';
const PATHNAME = '/settings/profile';
const STORAGE_KEY = `scroll-${PATHNAME}-${SCROLL_WRAPPER_ID}`;

const StyledViewport = styled.div`
  height: 120px;
  width: 320px;
`;

const StyledSection = styled.div`
  height: 120px;
`;

const meta: Meta<typeof ScrollRestorationEffect> = {
  title: 'UI/Utilities/Scroll/ScrollRestorationEffect',
  component: ScrollRestorationEffect,
  decorators: [ComponentDecorator],
};

export default meta;

export const SessionStorage: StoryObj<typeof ScrollRestorationEffect> = {
  beforeEach: () => {
    sessionStorage.setItem(STORAGE_KEY, '120');

    return () => sessionStorage.removeItem(STORAGE_KEY);
  },
  render: () => (
    <StyledViewport>
      <ScrollWrapper componentInstanceId={SCROLL_WRAPPER_ID}>
        <StyledSection>Profile</StyledSection>
        <StyledSection>Preferences</StyledSection>
        <StyledSection>Security</StyledSection>
        <ScrollRestorationEffect source="session-storage" pathname={PATHNAME} />
      </ScrollWrapper>
    </StyledViewport>
  ),
  play: async ({ canvasElement }) => {
    const scrollWrapper =
      within(canvasElement).getByText('Preferences').parentElement;

    await waitFor(() => expect(scrollWrapper?.scrollTop).toBe(120));

    scrollWrapper?.scrollTo({ top: 240 });
    await waitFor(() =>
      expect(sessionStorage.getItem(STORAGE_KEY)).toBe('240'),
    );

    scrollWrapper?.scrollTo({ top: 0 });
    await waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull());
  },
};
