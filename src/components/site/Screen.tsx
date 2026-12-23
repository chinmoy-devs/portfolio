import Image from 'next/image';
import type { Project, ScreenKind } from '@/data/projects';

/** Simple drawings for projects that have no screenshot yet. They hold no numbers on purpose. */
const DRAWINGS: Record<ScreenKind, React.ReactNode> = {
  shop: (
    <>
      <rect x="40" y="96" width="250" height="264" rx="18" className="fill-accent" />
      <path d="M118 262c0-70 94-70 94 0v44h-94z" className="fill-bg" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${312 + (i % 2) * 146} ${96 + Math.floor(i / 2) * 136})`}>
          <rect width="128" height="88" rx="14" className="fill-tint" />
          <circle cx="64" cy="44" r={16 + i * 4} className="fill-accent" />
          <rect y="100" width={70 + i * 12} height="10" rx="5" className="fill-ink" />
        </g>
      ))}
    </>
  ),
  board: (
    <>
      {[3, 2, 3, 1].map((cards, c) => (
        <g key={c} transform={`translate(${40 + c * 140} 96)`}>
          <rect width="124" height="264" rx="14" className="fill-tint" />
          <rect x="14" y="16" width={40 + c * 12} height="10" rx="5" className="fill-ink" />
          {Array.from({ length: cards }, (_, i) => (
            <rect key={i} x="12" y={42 + i * 70} width="100" height="58" rx="10" className={(i + c) % 3 === 1 ? 'fill-accent' : 'fill-paper'} />
          ))}
        </g>
      ))}
    </>
  ),
  image: (
    <>
      <rect x="40" y="96" width="380" height="264" rx="18" className="fill-tint" />
      <circle cx="318" cy="168" r="38" className="fill-accent" />
      <path d="M40 330 160 190l86 98 54-52 120 104v2a18 18 0 0 1-18 18H58a18 18 0 0 1-18-18z" className="fill-ink" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x="440" y={96 + i * 92} width="160" height="80" rx="14" className={i === 1 ? 'fill-accent' : 'fill-tint'} />
      ))}
    </>
  ),
  scan: (
    <>
      <rect x="40" y="96" width="560" height="264" rx="18" className="fill-ink" />
      <path d="M150 236c0-86 60-116 120-96 34 12 44 12 80 0 62-20 124 14 124 96 0 74-66 100-124 70-34-18-50-18-80 0-58 32-120 4-120-70z" className="fill-tint" />
      <rect x="352" y="172" width="104" height="92" rx="6" className="line-accent" />
      <path d="M40 150h560" className="line-accent" opacity="0.6" />
    </>
  ),
  mesh: (
    <>
      <path d="M110 150 270 110 420 170 560 120 510 300 340 330 180 300zM110 150l70 150M270 110l70 220M420 170l-240 130M420 170l90 130M270 110l240 190M560 120 340 330" className="line-ink" />
      {[[110, 150], [270, 110], [420, 170], [560, 120], [510, 300], [340, 330], [180, 300]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 2 ? 32 : 20} className={i % 3 === 2 ? 'fill-accent' : 'fill-ink'} />
      ))}
    </>
  ),
  charts: (
    <>
      <rect x="40" y="96" width="360" height="264" rx="18" className="fill-tint" />
      <path d="M64 310c50-10 60-90 110-90s60 60 100 40 50-110 102-120" className="line-accent" />
      {[60, 110, 84, 150, 120, 190].map((h, i) => (
        <rect key={i} x={424 + i * 30} y={360 - h} width="20" height={h} rx="6" className={i === 5 ? 'fill-accent' : 'fill-ink'} />
      ))}
    </>
  ),
};

export function Screen({ project }: { project: Project }) {
  if (project.image) {
    return <Image src={project.image} alt={`Screenshot of ${project.name}`} fill sizes="(min-width: 900px) 55vw, 92vw" className="object-cover object-top" />;
  }
  return (
    <svg viewBox="0 0 640 400" className="screen-drawing" aria-hidden="true">
      <text x="40" y="62">{project.name}</text>
      <rect x="500" y="38" width="100" height="30" rx="15" className="fill-accent" />
      {DRAWINGS[project.screen]}
    </svg>
  );
}
