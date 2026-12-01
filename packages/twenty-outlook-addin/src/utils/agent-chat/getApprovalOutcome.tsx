import { type ReactNode } from 'react';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import {
  IconAlertTriangle,
  IconCheck,
  IconLoader,
  IconX,
} from 'twenty-ui/icon';

import { i18n } from '../../shared/i18n';

type ApprovalOutcome = {
  icon: ReactNode;
  label: string;
  defaultReason?: string;
};

export const getApprovalOutcome = (
  status: ProposeToolCallToolResult['status'],
): ApprovalOutcome | null => {
  switch (status) {
    case 'approved':
      return { icon: <IconCheck size={14} />, label: i18n._('Approved') };
    case 'running':
      return { icon: <IconLoader size={14} />, label: i18n._('Running…') };
    case 'rejected':
      return { icon: <IconX size={14} />, label: i18n._('Rejected') };
    case 'failed':
      return {
        icon: <IconAlertTriangle size={14} />,
        label: i18n._('Failed'),
      };
    case 'conflict':
      return {
        icon: <IconAlertTriangle size={14} />,
        label: i18n._('Not run'),
        defaultReason: i18n._(
          'The record changed since it was proposed, so nothing was run.',
        ),
      };
    case 'skipped':
      return { icon: <IconX size={14} />, label: i18n._('Skipped') };
    case 'pending':
      return null;
  }
};
