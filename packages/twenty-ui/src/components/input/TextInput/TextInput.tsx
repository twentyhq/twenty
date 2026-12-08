import { mergeProps } from '@base-ui/react/merge-props';
import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import {
  type ChangeEvent,
  type CSSProperties,
  type FocusEventHandler,
  forwardRef,
  useId,
  useState,
} from 'react';

import { IconEye, IconEyeOff } from '@ui/icon';
import { Field } from '@ui/primitives/input/Field/Field';
import { useTheme } from '@ui/theme';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { PASSWORD_MANAGER_IGNORE_ATTRIBUTES } from './internal/PasswordManagerIgnoreAttributes';
import { TextInputAutogrowWrapper } from './internal/TextInputAutogrowWrapper';
import { turnIntoEmptyStringIfWhitespacesOnly } from './internal/turnIntoEmptyStringIfWhitespacesOnly';
import styles from './TextInput.module.scss';
import { type TextInputProps } from './types/TextInputProps';

const INPUT_TYPE_PASSWORD = 'password';

const TextInputComponent = forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      'aria-label': ariaLabel,
      className,
      label,
      hint,
      value,
      onChange,
      onFocus,
      onBlur,
      onKeyDown,
      fullWidth,
      width,
      error,
      noErrorHelper = false,
      required,
      type,
      autoFocus,
      placeholder,
      disabled,
      readOnly,
      tabIndex,
      RightIcon,
      onRightIconClick,
      LeftIcon,
      autoComplete,
      maxLength,
      sizeVariant = 'lg',
      inheritFontStyles = false,
      dataTestId,
      autoGrow = false,
      rightAdornment,
      leftAdornment,
      textClickOutsideId,
      ignorePasswordManagers = false,
      inputProps,
    },
    ref,
  ) => {
    const theme = useTheme();
    const mergedRef = useMergedRefs(ref, inputProps?.ref);

    const [passwordVisible, setPasswordVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const handleTogglePasswordVisibility = () => {
      setPasswordVisible(!passwordVisible);
    };

    const handleFocus: FocusEventHandler<HTMLInputElement> = (event) => {
      setIsFocused(true);
      onFocus?.(event);
    };

    const handleBlur: FocusEventHandler<HTMLInputElement> = (event) => {
      setIsFocused(false);
      onBlur?.(event);
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      onChange?.(turnIntoEmptyStringIfWhitespacesOnly(event.target.value));
    };

    const generatedId = useId();
    const instanceId = inputProps?.id ?? generatedId;
    const hintId = isNonEmptyString(hint) ? `${instanceId}-hint` : undefined;
    const describedBy =
      [inputProps?.['aria-describedby'], hintId]
        .filter(isNonEmptyString)
        .join(' ') || undefined;
    const widthStyle: CSSProperties & {
      '--tw-text-input-width'?: string | number;
    } = isDefined(width) ? { '--tw-text-input-width': width } : {};
    const mergedInputProps = mergeProps<'input'>(
      { style: widthStyle },
      inputProps,
      {
        onFocus: handleFocus,
        onBlur: handleBlur,
        onKeyDown,
        onChange: handleChange,
        'aria-describedby': describedBy,
      },
    );
    const hasError = isNonEmptyString(error);

    return (
      <Field.Root
        render={
          <div
            className={clsx(styles.root, className)}
            data-full-width={fullWidth === true || undefined}
            data-size={sizeVariant}
            data-click-outside-id={textClickOutsideId}
          />
        }
      >
        {label && (
          <Field.Label htmlFor={instanceId}>
            {label + (required ? '*' : '')}
          </Field.Label>
        )}
        <div className={styles.inputContainer}>
          {leftAdornment && (
            <div className={styles.adornment} data-position="left">
              {leftAdornment}
            </div>
          )}

          {!!LeftIcon && (
            <div className={styles.leftIconContainer} data-size={sizeVariant}>
              <div
                className={styles.icon}
                data-focused={isFocused || undefined}
              >
                <LeftIcon size={theme.icon.size.md} />
              </div>
            </div>
          )}

          <input
            className={styles.input}
            aria-label={ariaLabel}
            id={instanceId}
            width={width}
            data-testid={dataTestId}
            autoComplete={autoComplete ?? 'off'}
            {...(ignorePasswordManagers && PASSWORD_MANAGER_IGNORE_ATTRIBUTES)}
            tabIndex={tabIndex ?? 0}
            type={passwordVisible ? 'text' : type}
            autoFocus={autoFocus}
            disabled={disabled}
            readOnly={readOnly}
            placeholder={placeholder}
            required={required}
            value={value}
            maxLength={maxLength}
            data-fixed-width={isDefined(width) || undefined}
            data-left-icon={isDefined(LeftIcon) || undefined}
            data-right-icon={isDefined(RightIcon) || undefined}
            data-error={hasError || undefined}
            data-inherit-font-styles={inheritFontStyles || undefined}
            data-auto-grow={autoGrow || undefined}
            data-adornment={
              isNonEmptyString(leftAdornment)
                ? 'left'
                : isNonEmptyString(rightAdornment)
                  ? 'right'
                  : undefined
            }
            {...mergedInputProps}
            ref={mergedRef}
          />
          {rightAdornment && (
            <div className={styles.adornment} data-position="right">
              {rightAdornment}
            </div>
          )}
          <div className={styles.trailingIconContainer}>
            {!error && type === INPUT_TYPE_PASSWORD && (
              // Moved from twenty-front as is: the icon is a click target only.
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div
                className={styles.icon}
                data-clickable
                onClick={handleTogglePasswordVisibility}
                data-testid="reveal-password-button"
              >
                {passwordVisible ? (
                  <IconEyeOff size={theme.icon.size.md} />
                ) : (
                  <IconEye size={theme.icon.size.md} />
                )}
              </div>
            )}
            {!error && type !== INPUT_TYPE_PASSWORD && !!RightIcon && (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div
                className={styles.icon}
                data-clickable={isDefined(onRightIconClick) || undefined}
                onClick={onRightIconClick}
              >
                <RightIcon size={theme.icon.size.md} />
              </div>
            )}
          </div>
        </div>
        {isNonEmptyString(hint) && (
          <Field.Description id={hintId}>{hint}</Field.Description>
        )}
        {!noErrorHelper && error && (
          <div className={styles.errorHelper} aria-live="polite">
            <Field.Error match>{error}</Field.Error>
          </div>
        )}
      </Field.Root>
    );
  },
);

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  (props, ref) =>
    props.autoGrow ? (
      <TextInputAutogrowWrapper
        sizeVariant={props.sizeVariant}
        node={isNonEmptyString(props.value) ? props.value : props.placeholder}
      >
        <TextInputComponent {...props} ref={ref} fullWidth={true} />
      </TextInputAutogrowWrapper>
    ) : (
      <TextInputComponent {...props} ref={ref} />
    ),
);
