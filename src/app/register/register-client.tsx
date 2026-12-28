'use client';

import React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { requestRegistration } from '@/lib/actions/register';

/** Client-side validation for the registration request form. */
const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Name must be at least 2 characters.' })
    .max(80, { message: 'Name must be at most 80 characters.' }),
  email: z.string().trim().email({ message: 'Please enter a valid email address.' }),
});

/**
 * Registration request form. Submitting creates a pending account request for
 * an admin to review; the server always answers with the same generic message.
 */
export function RegisterClient({ initialEmail }: { initialEmail: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: initialEmail },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const result = await requestRegistration({
        name: values.name,
        email: values.email,
      });

      if (!result.success) {
        toast({
          variant: 'destructive',
          title: 'Could not submit request',
          description: result.error,
        });
        return;
      }

      setSubmittedMessage(result.message);
    } catch (error) {
      console.error('[REGISTER_SUBMIT_ERROR]:', error);
      toast({
        variant: 'destructive',
        title: 'Connection Error',
        description: 'Failed to reach the server. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="space-y-1">
          <CardTitle>Register</CardTitle>
          <CardDescription>
            Request an account. An administrator reviews every request before
            you can sign in.
          </CardDescription>
        </CardHeader>

        {submittedMessage ? (
          <>
            <CardContent>
              <p
                role="status"
                className="rounded-md border border-border p-3 text-center text-sm text-muted-foreground"
              >
                {submittedMessage}
              </p>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setSubmittedMessage(null)}
              >
                Use a different email
              </Button>
              <Button asChild variant="ghost" className="w-full">
                <Link href="/login">Back to sign in</Link>
              </Button>
            </CardFooter>
          </>
        ) : (
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your name" {...field} autoComplete="name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="name@example.com"
                          {...field}
                          autoComplete="email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Request account'
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
