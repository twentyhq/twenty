import { clsx } from 'clsx';

import styles from './AssistantAvatarLayer.module.scss';

type AssistantAvatarLayerProps = {
  className?: string;
  image: string;
};

export const AssistantAvatarLayer = ({
  className,
  image,
}: AssistantAvatarLayerProps) => {
  const imageUrl = `url("${image}")`;

  return (
    <span
      aria-hidden="true"
      className={clsx(styles.layer, className)}
      style={{ backgroundImage: imageUrl, maskImage: imageUrl }}
    />
  );
};
