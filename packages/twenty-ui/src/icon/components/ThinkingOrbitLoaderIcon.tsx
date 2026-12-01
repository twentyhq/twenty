import { type IconComponentProps } from '@ui/icon/types/IconComponent';

type ThinkingOrbitLoaderIconProps = Pick<
  IconComponentProps,
  'className' | 'size' | 'stroke'
>;

export const ThinkingOrbitLoaderIcon = ({
  className,
  size = 16,
  stroke = 1.6,
}: ThinkingOrbitLoaderIconProps) => {
  return (
    <svg
      data-twenty-icon=""
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M9.828 9.172a4 4 0 1 0 0 5.656a10 10 0 0 0 2.172 -2.828a10 10 0 0 1 2.172 -2.828a4 4 0 1 1 0 5.656a10 10 0 0 1 -2.172 -2.828a10 10 0 0 0 -2.172 -2.828"
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        strokeDasharray="6 94"
        strokeDashoffset="0"
      >
        <animate
          attributeName="stroke-dashoffset"
          values="0;-100;-200"
          dur="2.4s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="stroke-dasharray"
          values="6 94;100 0;6 94"
          dur="2.4s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  );
};
