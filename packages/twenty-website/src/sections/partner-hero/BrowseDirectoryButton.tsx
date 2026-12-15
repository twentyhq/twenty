'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';

import { PARTNER_DIRECTORY_ANCHOR_ID } from '@/platform/routing/partner-directory-anchor-id';
import { Button } from '@/ui';

export function BrowseDirectoryButton() {
  const { i18n } = useLingui();

  return (
    <Button
      href={`#${PARTNER_DIRECTORY_ANCHOR_ID}`}
      label={i18n._(msg`Browse partners`)}
    />
  );
}
