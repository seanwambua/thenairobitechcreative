'use client';

import React from 'react';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { requestMagicLink } from '@/lib/actions/magic-link';

/**
 * Validation schema for the login form.
 * Ensures data integrity before the request hits the network.
 */
const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
});

export function LoginClient() {
  const [isLoading, setIsLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const { toast } = useToast();

  // Safely get callback URL or default to dashboard to prevent open redirects.
  // Only same-origin relative paths are allowed (no protocol-relative or absolute URLs).
  const rawCallbackUrl = searchParams.get('callbackUrl') ?? '';
  const callbackUrl =
    rawCallbackUrl.startsWith('/') && !rawCallbackUrl.startsWith('//')
      ? rawCallbackUrl
      : '/dashboard';

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const result = await requestMagicLink({
        email: values.email,
        callbackUrl,
      });

      if (!result.success) {
        toast({
          variant: 'destructive',
          title: 'Could not send link',
          description: result.error,
        });
        return;
      }

      toast({
        title: 'Check your email',
        description: 'If an account exists for that email, a sign-in link has been sent.',
      });
      setSentMessage(result.message);
    } catch (error) {
      console.error('[AUTH_MAGIC_LINK_SUBMIT_ERROR]:', error);
      toast({
        variant: 'destructive',
        title: 'Connection Error',
        description: 'Failed to communicate with the auth server. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
        <div className="flex flex-col space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Sign In</h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and we&apos;ll send you a sign-in link.
          </p>
        </div>

        {sentMessage ? (
          <div className="space-y-4">
            <p
              role="status"
              className="rounded-md border border-border p-3 text-center text-sm text-muted-foreground"
            >
              {sentMessage}
            </p>
            <p className="text-center text-sm text-muted-foreground">
              The link expires in 15 minutes.
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setSentMessage(null)}
            >
              Use a different email
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="name@example.com" {...field} autoComplete="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send sign-in link'
                )}
              </Button>
            </form>
          </Form>
        )}
      </div>
    </div>
  );
}
