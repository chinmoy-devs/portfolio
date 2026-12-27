/** The road through the years. Shared by the page, which hangs the signs, and by the worker, which draws everything else. */

/** From one sign to the next, in metres or so. */
export const GAP = 60;
/** Where the horizon is, and how much is seen of the ground, as part of the height. */
export const HORIZON = 0.46;
export const LENS = 0.9;

/** Upright screens look down from higher up, on a narrower road. */
export const viewOf = (tall: boolean) => (tall ? { eye: 2.2, half: 1.25 } : { eye: 1.5, half: 2.3 });
/** How far from the eye a sign is when it is read: its posts then stand at 68% of the height. */
export const readAt = (tall: boolean) => (viewOf(tall).eye * LENS) / 0.225;

const bend = (z: number) => 9 * Math.sin(z / 38) + 3.4 * Math.sin(z / 17 + 1);
const turn = (z: number) => (9 / 38) * Math.cos(z / 38) + (3.4 / 17) * Math.cos(z / 17 + 1);
const hill = (z: number) => 1.1 * Math.sin(z / 27) + 0.5 * Math.sin(z / 12);
const slope = (z: number) => (1.1 / 27) * Math.cos(z / 27) + (0.5 / 12) * Math.cos(z / 12);

/** Middle of the road at `z`, seen from `eye`: to the right and up. */
export const roadAt = (z: number, eye: number): [number, number] => [
  bend(z) - bend(eye) - turn(eye) * (z - eye),
  hill(z) - hill(eye) - slope(eye) * (z - eye),
];
/** Which way the road goes, to move the hills behind it. */
export const heading = turn;
/** How hard the road bends, from -1 to 1. */
export const pull = (z: number) => (turn(z + 5) - turn(z)) / 0.05;

/** The year in which every stop begins. The first one is the empty road before school, the last one is today. */
export const YEARS = [2008, 2008, 2017, 2020, 2024, new Date().getFullYear()];
export const yearAt = (position: number) => {
  const k = Math.min(YEARS.length - 2, Math.max(0, Math.floor(position)));
  return YEARS[k] + (YEARS[k + 1] - YEARS[k]) * (position - k);
};
