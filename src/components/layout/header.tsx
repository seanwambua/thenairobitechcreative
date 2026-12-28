'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Stamp } from '@/components/stamp';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';
import { InquirySheet } from '../inquiry-sheet';
import { navLinks } from '@/lib/data';
import { useSession } from 'next-auth/react';
import { UserMenu, UserMenuMobile } from './user-menu';

export function Header({ logoUrl }: { logoUrl: string | null }) {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);

  const visibleNavItems = navLinks.filter(() => true);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-lg">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full">
            <Stamp logoUrl={logoUrl} />
          </div>
          <span className="font-headline text-xl font-semibold lg:hidden">
            NTC
          </span>
          <span className="hidden font-headline text-xl font-semibold lg:inline-block">
            The Nairobi Tech Creative
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          {visibleNavItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {status === 'authenticated' ? (
            <UserMenu user={session.user} />
          ) : (
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>
      {isOpen && (
        <div
          className={cn(
            'md:hidden',
            'border-t border-border/40 bg-background/95 backdrop-blur-lg'
          )}
        >
          <nav className="container mx-auto flex flex-col items-center gap-4 px-4 py-8">
            {visibleNavItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="w-full text-center font-medium text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => setIsOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <InquirySheet logoUrl={logoUrl}>
              <Button className="w-full">Get In Touch</Button>
            </InquirySheet>
            {status === 'authenticated' ? (
              <UserMenuMobile user={session.user} onNavigate={() => setIsOpen(false)} />
            ) : (
              <Button asChild variant="outline" className="w-full">
                <Link href="/login" onClick={() => setIsOpen(false)}>
                  Sign In
                </Link>
              </Button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
