'use client';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';

import { Button } from './Button';
import { EmptyState } from './EmptyState';

type FilterEmptyStateProps = {
  onClearAll: () => void;
  title: string;
};

export function FilterEmptyState({ onClearAll, title }: FilterEmptyStateProps) {
  const { i18n } = useLingui();

  return (
    <EmptyState
      action={
        <Button
          label={i18n._(msg`Clear all`)}
          onClick={onClearAll}
          size="small"
          variant="outlined"
        />
      }
      body={i18n._(msg`Try removing a filter.`)}
      title={title}
    />
  );
}
