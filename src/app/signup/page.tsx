import { redirect } from 'next/navigation';

/**
 * Password sign-up no longer exists. Accounts are requested from `/register`
 * (the link emailed to unknown/pending addresses) and approved by an admin, so
 * old links and bookmarks land on the sign-in page instead.
 */
export default function SignupPage() {
  redirect('/login');
}
