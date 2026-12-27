import { notFound } from 'next/navigation';
import { Editor } from '@/components/admin/Editor';
import { requireAdmin } from '@/lib/auth';
import { getAdminPost } from '@/lib/posts';

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (id === 'new') return <Editor key="new" />;
  const post = /^\d{1,9}$/.test(id) ? await getAdminPost(Number(id)) : undefined;
  if (!post) notFound();
  return <Editor key={post.id} post={post} />;
}
