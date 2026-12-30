import { type ReactNode } from 'react';

export type SectionListItem = {
  id: string;
  label: string;
  description?: string;
  icon: ReactNode;
  leadingAction?: ReactNode;
  view?: { label: string; onClick: () => void };
  edit?: { label: string; onClick: () => void };
  remove?: { label: string; onClick: () => void };
};
