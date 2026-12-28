'use client';
import Link from 'next/link';
import { Stamp } from '@/components/stamp';
import { PRIVACY_PATH } from '@/lib/privacy';

export function FooterUI({ logoUrl }: { logoUrl: string | null }) {
  return (
    <footer className="border-t border-border/50 bg-background">
      <div className="container mx-auto flex flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full">
            <Stamp logoUrl={logoUrl} />
          </div>
          <span className="font-headline text-lg font-semibold">
            The Nairobi Tech Creative
          </span>
        </div>
        <div className="flex flex-col items-center gap-2 sm:items-end">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} The Nairobi Tech Creative. All rights
            reserved.
          </p>
          <nav aria-label="Legal" className="flex items-center gap-4 text-sm">
            <Link
              href={PRIVACY_PATH}
              className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/#contact"
              className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Contact
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
