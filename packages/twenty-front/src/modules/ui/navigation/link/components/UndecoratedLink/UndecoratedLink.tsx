import { css } from '@linaria/core';
import React from 'react';
import { Link } from 'react-router-dom';

const styles = {
  undecoratedLink: css`
    & {
      text-decoration: none;
    }
  `,
};

type UndecoratedLinkProps = {
  to: string | number;
  children: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
};

export const UndecoratedLink = ({
  children,
  to,
  onClick,
}: UndecoratedLinkProps) => {
  return (
    <Link
      to={to as string}
      onClick={onClick}
      className={styles.undecoratedLink}
    >
      {children}
    </Link>
  );
};
