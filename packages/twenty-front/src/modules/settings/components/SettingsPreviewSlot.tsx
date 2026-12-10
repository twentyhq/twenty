import { styled } from '@linaria/react';

const StyledPreviewSlot = styled.div`
  &:empty {
    display: none;
  }
`;

type SettingsPreviewSlotProps = {
  onSlotElementChange: (slotElement: HTMLDivElement | null) => void;
};

export const SettingsPreviewSlot = ({
  onSlotElementChange,
}: SettingsPreviewSlotProps) => <StyledPreviewSlot ref={onSlotElementChange} />;
