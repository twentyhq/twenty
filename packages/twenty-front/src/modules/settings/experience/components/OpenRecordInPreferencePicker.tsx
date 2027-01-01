import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { SettingsRadioSettingsCard } from '@/settings/components/SettingsRadioSettingsCard';
import { OpenRecordInCardMedia } from '@/settings/experience/components/OpenRecordInCardMedia';
import { useOpenRecordInPreference } from '@/settings/experience/hooks/useOpenRecordInPreference';
import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ReactNode } from 'react';
import { OpenRecordIn } from 'twenty-shared/types';

type OpenRecordInPreferenceOption = {
  value: OpenRecordInWithoutSidePanel;
  title: MessageDescriptor;
  description: MessageDescriptor;
  cardMedia: ReactNode;
};

const openRecordInPreferenceOptions: OpenRecordInPreferenceOption[] = [
  {
    value: OpenRecordIn.RECORD_PAGE,
    title: msg`Full page`,
    description: msg`Open records on a dedicated page`,
    cardMedia: <OpenRecordInCardMedia type="full-page" />,
  },
  {
    value: OpenRecordIn.SPLIT_VIEW,
    title: msg`Split view`,
    description: msg`Open records beside their list`,
    cardMedia: <OpenRecordInCardMedia type="split-view" />,
  },
];

export const OpenRecordInPreferencePicker = () => {
  const { openRecordInPreference, setOpenRecordInPreference } =
    useOpenRecordInPreference();

  const handleChange = (value: OpenRecordInWithoutSidePanel) => {
    void setOpenRecordInPreference(value);
  };

  return (
    <SettingsRadioSettingsCard
      name="open-record-in-preference"
      onChange={handleChange}
      options={openRecordInPreferenceOptions}
      value={openRecordInPreference}
    />
  );
};
