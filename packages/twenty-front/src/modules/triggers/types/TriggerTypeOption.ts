import { type MessageDescriptor } from '@lingui/core';

export type TriggerTypeOption = {
  id: string;
  label: string;
  icon: string;
  unavailableReason?: MessageDescriptor | null;
  onSelect: () => void;
};
