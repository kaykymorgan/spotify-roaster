/** Roastify mark: a flame inside headphones. */
export default function Logo({
  size = 48,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path
        d="M13 42V35a19 19 0 0 1 38 0v7"
        fill="none"
        stroke="currentColor"
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <rect x="7" y="36" width="10" height="17" rx="4.5" />
      <rect x="47" y="36" width="10" height="17" rx="4.5" />
      <path
        fillRule="evenodd"
        d="M32 21c1.5 6 8.5 9.5 8.5 19.5a8.5 8.5 0 0 1-17 0c0-4.5 2.5-7.5 4.5-9.5.5 3 1.8 4.6 3.6 5.2C30.6 31 29.5 26 32 21ZM32.5 37.5c1.8 2 3.5 3.6 3.5 6a4 4 0 0 1-8 0c0-1.8 1-3 2.2-4 .4 1 .9 1.6 1.7 1.8-.2-1.3 0-2.5.6-3.8Z"
      />
    </svg>
  );
}
