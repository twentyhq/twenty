import { formatQueueJobProgressLabel } from '@/queue-job/utils/formatQueueJobProgressLabel';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { Trans, useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode, useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

const MINIMUM_DISPLAYED_UNINSTALL_PROGRESS = 10;

export type SettingsApplicationMoreActionsLink = {
  label: string;
  Icon: ReactNode;
  onClick: () => void;
};

type SettingsApplicationMoreActionsDropdownProps = {
  applicationId: string;
  links: SettingsApplicationMoreActionsLink[];
  onUninstall?: () => void;
  isUninstalling?: boolean;
  uninstallProgress?: number;
  uninstallDisabledReason?: string;
};

export const SettingsApplicationMoreActionsDropdown = ({
  applicationId,
  links,
  onUninstall,
  isUninstalling,
  uninstallProgress,
  uninstallDisabledReason,
}: SettingsApplicationMoreActionsDropdownProps) => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const uninstallDialogId = useId();

  const confirmationValue = t`yes`;
  const displayedUninstallProgress = formatQueueJobProgressLabel(
    Math.max(uninstallProgress ?? 0, MINIMUM_DISPLAYED_UNINSTALL_PROGRESS),
  );
  const isUninstallBlocked = isNonEmptyString(uninstallDisabledReason);

  return (
    <>
      {isUninstalling && (
        <Button
          startIcon={<IconTrash />}
          variant="outline"
          color="danger"
          size="sm"
          loading
          loadingPosition="end"
        >{t`Uninstalling ${displayedUninstallProgress}`}</Button>
      )}
      <DropdownRoot
        type="menu"
        dropdownId={`settings-application-more-actions-${applicationId}`}
      >
        <Dropdown.Trigger
          render={
            <IconButton
              size="sm"
              variant="outline"
              aria-label={t`More actions`}
            >
              <IconDotsVertical />
            </IconButton>
          }
        />
        <DropdownContent align="start">
          <Dropdown.Section>
            {links.map(({ label, Icon, onClick }) => (
              <Dropdown.ActionItem
                key={label}
                startIcon={Icon}
                onClick={onClick}
              >
                {label}
              </Dropdown.ActionItem>
            ))}
            {isDefined(onUninstall) && (
              <Tooltip
                content={uninstallDisabledReason}
                side="bottom"
                positionMethod="fixed"
                delay={TooltipDelay.shortDelay}
                disabled={!isUninstallBlocked}
              >
                <span tabIndex={isUninstallBlocked ? 0 : undefined}>
                  <Dropdown.ActionItem
                    color="danger"
                    startIcon={<IconTrash />}
                    disabled={isUninstallBlocked || isUninstalling}
                    onClick={() => openDialog(uninstallDialogId)}
                  >{t`Uninstall`}</Dropdown.ActionItem>
                </span>
              </Tooltip>
            )}
          </Dropdown.Section>
        </DropdownContent>
      </DropdownRoot>
      {isDefined(onUninstall) && (
        <ConfirmationDialog
          confirmationPlaceholder={confirmationValue}
          confirmationValue={confirmationValue}
          dialogId={uninstallDialogId}
          title={t`Uninstall Application?`}
          subtitle={
            <Trans>
              Please type {`"${confirmationValue}"`} to confirm you want to
              uninstall this application.
            </Trans>
          }
          onConfirmClick={onUninstall}
          confirmButtonText={t`Uninstall`}
          loading={isUninstalling}
        />
      )}
    </>
  );
};
