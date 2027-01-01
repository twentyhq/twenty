import { useGetScrollWrapperElement } from '@/ui/utilities/scroll/hooks/useGetScrollWrapperElement';
import { useHTMLElementByIdWhenAvailable } from '~/hooks/useHTMLElementByIdWhenAvailable';

export const useScrollWrapperHTMLElement = (
  targetComponentInstanceId?: string,
) => {
  const { scrollWrapperId, getScrollWrapperElement } =
    useGetScrollWrapperElement(targetComponentInstanceId);

  const { element: scrollWrapperHTMLElement } =
    useHTMLElementByIdWhenAvailable(scrollWrapperId);

  return {
    scrollWrapperHTMLElement,
    getScrollWrapperElement,
  };
};
