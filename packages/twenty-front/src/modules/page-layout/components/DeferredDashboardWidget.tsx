import { useScrollWrapperHTMLElement } from '@/ui/utilities/scroll/hooks/useScrollWrapperHTMLElement';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useInView } from 'react-intersection-observer';

const StyledWidgetSlot = styled.div`
  height: 100%;
`;

type DeferredDashboardWidgetProps = {
  children: ReactNode;
  loadImmediately: boolean;
};

export const DeferredDashboardWidget = ({
  children,
  loadImmediately,
}: DeferredDashboardWidgetProps) => {
  const { scrollWrapperHTMLElement } = useScrollWrapperHTMLElement();
  const { ref, inView } = useInView({
    root: scrollWrapperHTMLElement,
    rootMargin: '200px 0px',
    triggerOnce: true,
    fallbackInView: true,
    skip: loadImmediately,
  });

  return loadImmediately || inView ? children : <StyledWidgetSlot ref={ref} />;
};
