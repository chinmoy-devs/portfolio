import { MediaLibrary } from '@/components/admin/MediaLibrary';
import { requireAdmin } from '@/lib/auth';
import { listMedia } from '@/lib/media';

export default async function MediaPage() {
  await requireAdmin();
  const media = await listMedia();
  return (
    <main className="admin-main">
      <div className="admin-head">
        <div>
          <h1 className="display">Media</h1>
          <p>
            {media.length} {media.length === 1 ? 'picture' : 'pictures'}
          </p>
        </div>
      </div>
      <MediaLibrary media={media} />
    </main>
  );
}
