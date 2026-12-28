'use client';

import { useState } from 'react';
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
import { Loader2, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { requestPasswordReset } from '@/lib/actions/password-reset';

/**
 * Validation schema for the forgot-password form.
 */
const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
});

export function ForgotPasswordClient() {
  const [isLoading, setIsLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const response = await requestPasswordReset({ email: values.email });

      if (!response.success) {
        toast({
          variant: 'destructive',
          title: 'Could not send reset link',
          description: response.error,
        });
        return;
      }

      const message =
        response.message ??
        'If an account exists for that email, a reset link has been sent.';

      toast({ title: 'Check your email', description: message });
      setSentMessage(message);
    } catch (error) {
      console.error('[FORGOT_PASSWORD_SUBMIT_ERROR]:', error);
      toast({
        variant: 'destructive',
        title: 'Connection Error',
        description: 'Failed to reach the server. Please check your network and try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
        <div className="flex flex-col space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Forgot Password</h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and we&apos;ll send you a link to reset your password
          </p>
        </div>

        {sentMessage ? (
          <div
            role="status"
            className="flex flex-col items-center space-y-3 rounded-md border border-border p-4 text-center"
          >
            <MailCheck className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">{sentMessage}</p>
            <p className="text-xs text-muted-foreground">
              The link expires in one hour. Check your spam folder if it does not arrive.
            </p>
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
                  'Send reset link'
                )}
              </Button>
            </form>
          </Form>
        )}

        <p className="px-8 text-center text-sm text-muted-foreground">
          Remembered your password?{' '}
          <Link href="/login" className="underline underline-offset-4 hover:text-primary">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
