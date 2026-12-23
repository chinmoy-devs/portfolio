/** C and D, the initials, as the two halves of a code tag. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <path fill="currentColor" d="M41.2 8.1Q46 3 46.0 10.0L46.0 27.0Q46 31 43.3 34.0L31.0 47.8Q29 50 31.0 52.2L43.3 66.0Q46 69 46.0 73.0L46.0 90.0Q46 97 41.2 91.9L8.2 56.6Q2 50 8.2 43.4Z" />
      <path fill="var(--logo-d, var(--blue))" d="M54.0 10.0Q54 3 58.8 8.1L91.8 43.4Q98 50 91.8 56.6L58.8 91.9Q54 97 54.0 90.0Z" />
    </svg>
  );
}
