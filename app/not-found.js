import Link from 'next/link';
import { LESSONS } from '@/lib/content/curriculum';

/* Without this, an unknown URL gets Next's default 404, which shares none of
   the app's styling. Deployed, that is the page a stale or mistyped link
   lands on, so it should look like it belongs. */
export const metadata = { title: 'Not found — OS Lab' };

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center px-6 py-20">
      <div className="max-w-[46ch]">
        <div className="font-mono text-[11px] tracking-[0.1em] uppercase text-[var(--text-faint)]">
          404
        </div>

        <h1 className="text-[28px] leading-[1.15] tracking-[-0.02em] mt-2 [font-weight:640]">
          No lesson at this address
        </h1>

        <p className="mt-3 text-[var(--text-secondary)] leading-relaxed">
          The link may be mistyped or out of date. Every lesson lives at a URL
          of the form <code className="font-mono text-[0.9em] bg-[var(--surface-2)] border border-[var(--line)] rounded px-1.5 py-px">/lesson/step</code>.
        </p>

        <Link
          href={`/${LESSONS[0].id}/1`}
          className="inline-flex items-center gap-2.5 mt-6 px-4 py-[13px] rounded-xl border border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--page)] text-sm [font-weight:560] cursor-pointer"
        >
          Start from the first lesson →
        </Link>
      </div>
    </main>
  );
}
