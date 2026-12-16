import { useEffect } from 'react';

type WorkflowCodeFieldsDynamicEnumDefaultValueEffectProps = {
  defaultValue: string;
  onApply: (defaultValue: string) => void;
};

export const WorkflowCodeFieldsDynamicEnumDefaultValueEffect = ({
  defaultValue,
  onApply,
}: WorkflowCodeFieldsDynamicEnumDefaultValueEffectProps) => {
  useEffect(() => {
    onApply(defaultValue);
  }, [defaultValue, onApply]);

  return null;
};
