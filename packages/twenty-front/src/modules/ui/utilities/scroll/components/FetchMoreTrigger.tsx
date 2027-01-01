import { styled } from '@linaria/react';
import { useInView } from 'react-intersection-observer';

const StyledFetchMoreTrigger = styled.div`
  height: 1px;
  min-height: 1px;
  width: 100%;
`;

type FetchMoreTriggerProps = {
  hasNextPage: boolean;
  onFetchMore?: () => void;
};

export const FetchMoreTrigger = ({
  hasNextPage,
  onFetchMore,
}: FetchMoreTriggerProps) => {
  const { ref } = useInView({
    onChange: (inView) => {
      if (inView) {
        onFetchMore?.();
      }
    },
  });

  if (!hasNextPage) {
    return null;
  }

  return <StyledFetchMoreTrigger ref={ref} />;
};
