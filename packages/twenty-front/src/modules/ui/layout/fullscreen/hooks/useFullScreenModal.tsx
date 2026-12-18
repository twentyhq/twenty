import { FullScreenModal } from '@/ui/layout/fullscreen/components/FullScreenModal';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { type ReactNode, useRef } from 'react';
import { createPortal } from 'react-dom';

type UseFullScreenModalProps = {
  links: BreadcrumbProps['links'];
  onClose: () => void;
  hasClosePageButton?: boolean;
  actions?: ReactNode;
};

export const useFullScreenModal = ({
  links,
  onClose,
  hasClosePageButton = true,
  actions,
}: UseFullScreenModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null);

  const renderFullScreenModal = (
    children: React.ReactNode,
    isOpen: boolean,
  ) => {
    if (!isOpen) {
      return null;
    }

    return createPortal(
      <FullScreenModal
        ref={overlayRef}
        links={links}
        onClose={onClose}
        hasClosePageButton={hasClosePageButton}
        actions={actions}
      >
        {children}
      </FullScreenModal>,
      document.body,
    );
  };

  return {
    overlayRef,
    renderFullScreenModal,
  };
};
