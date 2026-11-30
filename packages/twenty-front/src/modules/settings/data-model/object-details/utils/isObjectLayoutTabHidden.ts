import { type SettingsTabObject } from '@/settings/types/SettingsTabObject';
import { StandardObjectNameSingular } from 'twenty-shared/types';

export const isObjectLayoutTabHidden = ({
  isRemote,
  nameSingular,
}: SettingsTabObject) =>
  isRemote || nameSingular === StandardObjectNameSingular.Dashboard;
