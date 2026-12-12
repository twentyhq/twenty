import { ManagedIframeEnableButton } from '@/media-access/components/ManagedIframeEnableButton';
import { ManagedIframeMediaAccessSessionEffect } from '@/media-access/components/ManagedIframeMediaAccessSessionEffect';
import { ManagedIframeRevokedApprovalEffect } from '@/media-access/components/ManagedIframeRevokedApprovalEffect';
import { iframeMediaApprovalsState } from '@/media-access/states/iframeMediaApprovalsState';
import { type ManagedIframeElementProps } from '@/media-access/types/ManagedIframeElementProps';
import { getDelegatedIframeMediaPermission } from '@/media-access/utils/getDelegatedIframeMediaPermission';
import { getIframeMediaApprovalKey } from '@/media-access/utils/getIframeMediaApprovalKey';
import { isIframeMediaPermissionCovered } from '@/media-access/utils/isIframeMediaPermissionCovered';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import omit from 'lodash.omit';
import { Fragment, useCallback, useId, useState } from 'react';
import { type IframeMediaPermission } from 'twenty-shared/types';
import { getIframeMediaAllow, isDefined } from 'twenty-shared/utils';

type ManagedIframeSessionProps = ManagedIframeElementProps & {
  ownerId: string;
  ownerName: string;
  grantedPermission: IframeMediaPermission | null;
  permission: IframeMediaPermission | null;
};

const getEnableLabel = (permission: IframeMediaPermission) => {
  if (permission.microphone && permission.camera) {
    return t`Enable microphone and camera`;
  }

  if (permission.camera) {
    return t`Enable camera`;
  }

  return t`Enable microphone`;
};

export const ManagedIframeSession = ({
  src,
  srcDoc,
  title,
  className,
  style,
  width,
  height,
  hidden,
  onLoad,
  onError,
  sandbox,
  allow,
  allowFullScreen,
  renderIframe,
  iframeElement,
  enableButtonClassName,
  ownerId,
  ownerName,
  grantedPermission,
  permission,
}: ManagedIframeSessionProps) => {
  const mediaAccessSessionId = useId();
  const [nativeIframeElement, setNativeIframeElement] =
    useState<HTMLIFrameElement | null>(null);
  const [iframeMediaApprovals, setIframeMediaApprovals] = useAtomState(
    iframeMediaApprovalsState,
  );
  const approvalKey = getIframeMediaApprovalKey({ ownerId, src });
  const activatedPermission = iframeMediaApprovals[approvalKey] ?? null;
  const delegatedPermission = getDelegatedIframeMediaPermission({
    activatedPermission,
    grantedPermission,
    permission,
  });
  const isActivated = isDefined(delegatedPermission);
  const isAvailablePermissionActivated =
    isDefined(permission) &&
    isIframeMediaPermissionCovered({
      permission,
      coveringPermission: delegatedPermission,
    });
  const isApprovalRevoked =
    isDefined(activatedPermission) &&
    !isIframeMediaPermissionCovered({
      permission: activatedPermission,
      coveringPermission: grantedPermission,
    });

  const anchorElement = iframeElement ?? nativeIframeElement;
  const handleDeactivate = useCallback(() => {
    setIframeMediaApprovals((approvals) => omit(approvals, approvalKey));
  }, [approvalKey, setIframeMediaApprovals]);
  const handleEnable = () => {
    if (!isDefined(permission)) {
      return;
    }

    if (
      !window.confirm(
        [
          t`Enable media access for ${ownerName}?`,
          getEnableLabel(permission),
          permission.origin,
        ].join('\n'),
      )
    ) {
      return;
    }

    const previousApproval = isApprovalRevoked ? null : activatedPermission;

    setIframeMediaApprovals((approvals) => ({
      ...approvals,
      [approvalKey]: {
        origin: permission.origin,
        microphone:
          permission.microphone || (previousApproval?.microphone ?? false),
        camera: permission.camera || (previousApproval?.camera ?? false),
      },
    }));
  };
  const iframeAllow = getIframeMediaAllow({
    allow,
    permission: delegatedPermission,
  });
  const iframeSandbox =
    isActivated && isDefined(sandbox)
      ? [
          ...new Set([
            ...sandbox.split(/\s+/).filter(isNonEmptyString),
            'allow-same-origin',
          ]),
        ].join(' ')
      : sandbox;

  return (
    <>
      {isApprovalRevoked && (
        <ManagedIframeRevokedApprovalEffect onRevoked={handleDeactivate} />
      )}
      {isDefined(delegatedPermission) && (
        <ManagedIframeMediaAccessSessionEffect
          id={mediaAccessSessionId}
          ownerId={ownerId}
          ownerName={ownerName}
          permission={delegatedPermission}
          onStop={handleDeactivate}
        />
      )}
      <Fragment key={iframeAllow}>
        {isDefined(renderIframe) ? (
          renderIframe({ allow: iframeAllow, sandbox: iframeSandbox })
        ) : (
          <iframe
            ref={setNativeIframeElement}
            src={src}
            srcDoc={srcDoc}
            title={title}
            className={className}
            style={style}
            width={width}
            height={height}
            hidden={hidden}
            onLoad={onLoad}
            onError={onError}
            sandbox={iframeSandbox}
            allow={iframeAllow}
            allowFullScreen={allowFullScreen}
          />
        )}
      </Fragment>
      {isDefined(permission) &&
        !isAvailablePermissionActivated &&
        !hidden &&
        isDefined(anchorElement) && (
          <ManagedIframeEnableButton
            anchorElement={anchorElement}
            className={enableButtonClassName}
            label={getEnableLabel(permission)}
            onClick={handleEnable}
          />
        )}
    </>
  );
};
