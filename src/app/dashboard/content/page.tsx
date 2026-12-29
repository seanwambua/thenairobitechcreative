import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ContentClient } from './content-client';
import { getPosts } from '@/lib/actions/posts';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function ContentPage() {
  const session = await auth();
  if (!session?.user) {
    return redirect('/login');
  }
  if (session.user.role !== Role.ADMIN) {
    return redirect('/unauthorized');
  }
  const posts = await getPosts();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Blog Posts</CardTitle>
          <CardDescription>
            Manage your articles and blog content.
          </CardDescription>
        </div>
      </CardHeader>
      <ContentClient initialPosts={posts} />
    </Card>
  );
}
