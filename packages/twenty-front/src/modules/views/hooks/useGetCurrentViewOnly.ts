import { useCurrentViewAtom } from '@/views/hooks/useCurrentViewAtom';
import { useAtomValue } from 'jotai';

export const useGetCurrentViewOnly = () => {
  const view = useAtomValue(useCurrentViewAtom());

  return { currentView: view?.currentView };
};
