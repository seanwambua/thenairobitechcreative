import { redirect } from 'next/navigation';

/**
 * Sign-up is closed: accounts are created by administrators, and sign-in is
 * passwordless. Old links and bookmarks land on the sign-in page instead.
 */
export default function SignupPage() {
  redirect('/login');
}
