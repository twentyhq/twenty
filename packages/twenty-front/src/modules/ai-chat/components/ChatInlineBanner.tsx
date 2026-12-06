import {
  type InlineBannerProps,
  InlineBanner,
} from 'twenty-ui/components/feedback';

type ChatInlineBannerProps = Pick<
  InlineBannerProps,
  'children' | 'action' | 'status'
>;

export const ChatInlineBanner = ({
  children,
  action,
  status = 'error',
}: ChatInlineBannerProps) => (
  <InlineBanner embedded status={status} action={action}>
    {children}
  </InlineBanner>
);
