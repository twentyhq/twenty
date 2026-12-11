import { type ReactNode } from 'react';

import { SettingsPreviewCard } from '@/settings/components/SettingsPreviewCard';
import { SettingsPreviewCover } from '@/settings/components/SettingsPreviewCover';

type SettingsPreviewBannerProps = {
  children: ReactNode;
  isHeightFixed?: boolean;
};

export const SettingsPreviewBanner = ({
  children,
  isHeightFixed = true,
}: SettingsPreviewBannerProps) => (
  <SettingsPreviewCard
    hasPreviewGutter={false}
    isPreviewTitleVisible={false}
    preview={
      <SettingsPreviewCover isHeightFixed={isHeightFixed}>
        {children}
      </SettingsPreviewCover>
    }
  />
);
