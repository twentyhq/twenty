import { useUpdateViewFromCurrentState } from '@/views/view-picker/hooks/useUpdateViewFromCurrentState';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';

export const useViewPickerClose = (isOpen: boolean) => {
  const { updateViewFromCurrentState } = useUpdateViewFromCurrentState();
  const { viewPickerMode, setViewPickerMode } = useViewPickerMode();

  const handleClose = async () => {
    if (isOpen && viewPickerMode === 'edit') {
      await updateViewFromCurrentState();
    }

    setViewPickerMode('list');
  };

  return { viewPickerMode, handleClose };
};
