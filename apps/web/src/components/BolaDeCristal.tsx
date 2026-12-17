/** BolaDeCristal — el ícono del oráculo. Mismo trazo que los de lucide. */
export function BolaDeCristal({ size = 20, className }: { size?: number | string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9.5" r="7.5" />
      <path d="M6.5 15 5 20.5c-.1.5.2 1 .8 1h12.4c.6 0 .9-.5.8-1L17.5 15" />
      <path d="M8 9.5a4 4 0 0 1 4-4" />
      <path d="M14.5 9.5v3M13 11h3" />
    </svg>
  );
}
