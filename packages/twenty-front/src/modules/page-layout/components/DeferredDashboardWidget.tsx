import { useScrollWrapperHTMLElement } from '@/ui/utilities/scroll/hooks/useScrollWrapperHTMLElement';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useInView } from 'react-intersection-observer';

const StyledWidgetSlot = styled.div`
  height: 100%;
`;

type DeferredDashboardWidgetProps = {
  children: ReactNode;
  shouldLoadImmediately: boolean;
};

export const DeferredDashboardWidget = ({
  children,
  shouldLoadImmediately,
}: DeferredDashboardWidgetProps) => {
  const { scrollWrapperHTMLElement } = useScrollWrapperHTMLElement();
  const { ref, inView } = useInView({
    root: scrollWrapperHTMLElement,
    rootMargin: '200px 0px',
    triggerOnce: true,
    fallbackInView: true,
    skip: shouldLoadImmediately,
  });

  return shouldLoadImmediately || inView ? (
    children
  ) : (
    <StyledWidgetSlot ref={ref} />
  );
};
