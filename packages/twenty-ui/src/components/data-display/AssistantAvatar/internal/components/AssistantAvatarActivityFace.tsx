import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { AssistantAvatarLayer } from './AssistantAvatarLayer';
import styles from './AssistantAvatarActivityFace.module.scss';

type AssistantAvatarActivityFaceProps = {
  idleFace: AssistantAvatarFace;
  eyesClosed?: boolean;
  faceAssets: Record<AssistantAvatarFace, string>;
};

export const AssistantAvatarActivityFace = ({
  faceAssets,
  idleFace,
  eyesClosed,
}: AssistantAvatarActivityFaceProps) => (
  <span aria-hidden="true" className={styles.root}>
    <span className={styles.idle} data-eyes-closed={eyesClosed || undefined}>
      <AssistantAvatarLayer
        pose={idleFace}
        image={faceAssets[idleFace]}
        className={styles.eyes}
      />
    </span>
    <span className={styles.working}>
      <AssistantAvatarLayer
        pose="left"
        image={faceAssets.default}
        className={styles.eyes}
      />
      <AssistantAvatarLayer
        pose="right"
        image={faceAssets.default}
        className={styles.eyes}
      />
    </span>
  </span>
);
