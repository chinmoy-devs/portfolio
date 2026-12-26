import Image from 'next/image';
import type { Project } from '@/data/projects';

type Props = {
  project: Project;
  open: boolean;
  /** This project or the one beside it is open. */
  near: boolean;
};

/**
 * What a project shows on the laptop: three moments of the real site, one after the other. The first picture of every
 * project loads as soon as the section comes close, so the screen is not empty after a jump. The others follow when it is near.
 */
export function Screen({ project, open, near }: Props) {
  return (
    <div className="screen-shots" data-open={open || undefined}>
      {(near ? [1, 2, 3] : [1]).map((n) => (
        <Image key={n} src={`/projects/${project.id}-${n}.webp`} alt="" fill loading="lazy" sizes="(min-width: 900px) 44vw, 74vw" />
      ))}
    </div>
  );
}
