import Image from 'next/image';
import type { Project } from '@/data/projects';

/** What a project shows on the laptop: three moments of the real site, one after the other. */
export function Screen({ project, open }: { project: Project; open: boolean }) {
  return (
    <div className="screen-shots" data-open={open || undefined}>
      {[1, 2, 3].map((n) => (
        <Image key={n} src={`/projects/${project.id}-${n}.webp`} alt="" fill loading="eager" sizes="(min-width: 900px) 44vw, 74vw" />
      ))}
    </div>
  );
}
