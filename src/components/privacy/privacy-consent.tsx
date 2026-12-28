'use client';

import Link from 'next/link';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { CONSENT_TEXT, PRIVACY_PATH } from '@/lib/privacy';

interface PrivacyConsentProps {
  /** Unique id used to associate the checkbox with its label. */
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Required consent checkbox shown at the point of collection.
 *
 * The notice links to the privacy policy; the caller is responsible for
 * blocking submission until `checked` is true.
 */
export function PrivacyConsent({
  id,
  checked,
  onCheckedChange,
  disabled,
  className,
}: PrivacyConsentProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-md border border-border/60 bg-muted/40 p-3',
        className
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        disabled={disabled}
        className="mt-0.5"
      />
      <Label
        htmlFor={id}
        className="cursor-pointer text-sm font-normal leading-snug text-muted-foreground"
      >
        {CONSENT_TEXT}{' '}
        <Link
          href={PRIVACY_PATH}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
        >
          Privacy Policy
        </Link>
        .
      </Label>
    </div>
  );
}
