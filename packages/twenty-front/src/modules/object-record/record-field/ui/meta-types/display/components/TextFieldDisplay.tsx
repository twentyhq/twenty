import { useTextFieldDisplay } from '@/object-record/record-field/ui/meta-types/hooks/useTextFieldDisplay';
import { TextDisplay } from '@/ui/field/display/components/TextDisplay/TextDisplay';

export const TextFieldDisplay = () => {
  const { fieldValue, displayedMaxRows } = useTextFieldDisplay();

  return <TextDisplay text={fieldValue} displayedMaxRows={displayedMaxRows} />;
};
