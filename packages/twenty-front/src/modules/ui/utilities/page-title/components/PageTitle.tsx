import { Helmet } from '@dr.pogodin/react-helmet';
import { useState } from 'react';

import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { PageTitleMountEffect } from '@/ui/utilities/page-title/components/PageTitleMountEffect';

type PageTitleProps = {
  title: string;
};

export const PageTitle = (props: PageTitleProps) => {
  const workspaceSurface = useWorkspaceSurface();
  const [isMounted, setIsMounted] = useState(false);

  if (workspaceSurface.type === 'side-panel') {
    return null;
  }

  // Helmet registers its title while rendering and only removes it on unmount,
  // so a mount that never commits (a sibling suspends) would leak its title.
  return (
    <>
      <PageTitleMountEffect setIsMounted={setIsMounted} />
      {isMounted && (
        <Helmet>
          <title>{props.title}</title>
        </Helmet>
      )}
    </>
  );
};
