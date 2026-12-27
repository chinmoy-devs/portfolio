import Image from 'next/image';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { TOPICS, formatDate } from '@/data/posts';
import { requireAdmin } from '@/lib/auth';
import { listAdminPosts } from '@/lib/posts';

export default async function AdminPage() {
  await requireAdmin();
  const posts = await listAdminPosts();
  const drafts = posts.filter(({ status }) => status === 'draft').length;
  return (
    <main className="admin-main">
      <div className="admin-head">
        <div>
          <h1 className="display">Articles</h1>
          <p>
            {posts.length - drafts} online, {drafts} {drafts === 1 ? 'draft' : 'drafts'}
          </p>
        </div>
        <Link href="/admin/posts/new" className="button">
          <Plus size={20} aria-hidden="true" />
          New article
        </Link>
      </div>
      {posts.length === 0 && <p>No articles yet. Write the first one.</p>}
      <ul className="admin-list">
        {posts.map((post) => (
          <li key={post.id}>
            <div className="admin-thumb">{post.cover && <Image src={post.cover} alt="" fill sizes="140px" className="object-cover" />}</div>
            <div>
              <h2>
                <Link href={`/admin/posts/${post.id}`} className="card-link">
                  {post.title}
                </Link>
              </h2>
              <p>
                {TOPICS[post.topic]}, {post.published ? formatDate(post.published) : 'never published'}
              </p>
            </div>
            <span className={post.status === 'published' ? 'admin-online' : 'admin-draft'}>{post.status === 'published' ? 'Online' : 'Draft'}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
