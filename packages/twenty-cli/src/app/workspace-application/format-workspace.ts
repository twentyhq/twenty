import { isNonEmptyString } from '@sniptt/guards';

import { type WorkspaceApplication } from '@/app/workspace-application/workspace-application.type';
import { formatDataValue } from '@/data/format-data-value';

export const formatWorkspace = ({
  id,
  displayName,
}: WorkspaceApplication['workspace']) =>
  isNonEmptyString(displayName)
    ? `${formatDataValue(displayName)} (${id})`
    : id;
