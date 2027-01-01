import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { expect, waitFor } from 'storybook/test';
import { SettingsPath } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, getSettingsPath } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';

const SCROLL_WRAPPER_ID = `scroll-wrapper-settings-page-container-${SettingsPath.ProfilePage}`;
const PATHNAME = getSettingsPath(SettingsPath.ProfilePage);
const STORAGE_KEY = `scroll-${PATHNAME}-${SCROLL_WRAPPER_ID}`;

const StyledViewport = styled.div`
  height: 120px;
  width: 320px;
`;

const StyledSection = styled.div`
  height: 120px;
`;

const meta: Meta<typeof SettingsPageContainer> = {
  title: 'Modules/Settings/SettingsPageContainer',
  component: SettingsPageContainer,
  decorators: [ComponentDecorator],
};

export default meta;

export const ScrollRestoration: StoryObj<typeof SettingsPageContainer> = {
  beforeEach: () => {
    sessionStorage.setItem(STORAGE_KEY, '120');

    return () => sessionStorage.removeItem(STORAGE_KEY);
  },
  render: () => (
    <MemoryRouter initialEntries={[PATHNAME]}>
      <StyledViewport>
        <SettingsPageContainer>
          <StyledSection>Profile</StyledSection>
          <StyledSection>Preferences</StyledSection>
          <StyledSection>Security</StyledSection>
        </SettingsPageContainer>
      </StyledViewport>
    </MemoryRouter>
  ),
  play: async ({ canvasElement }) => {
    const scrollWrapper = canvasElement.querySelector(
      `#scroll-wrapper-${SCROLL_WRAPPER_ID}`,
    );
    assertIsDefinedOrThrow(scrollWrapper);

    await waitFor(() => expect(scrollWrapper.scrollTop).toBe(120));

    scrollWrapper.scrollTo({ top: 240 });
    await waitFor(() =>
      expect(sessionStorage.getItem(STORAGE_KEY)).toBe('240'),
    );

    scrollWrapper.scrollTo({ top: 0 });
    await waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull());
  },
};
