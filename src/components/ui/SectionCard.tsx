/**
 * What this file does:
 * Provides the repeated card shell used by the dashboard and detail pages.
 * What calls it:
 * Page-level components across the app shell.
 * What it calls:
 * Nothing beyond React JSX.
 * One thing a junior engineer would likely get wrong:
 * Building one-off layout wrappers until spacing and border rules drift all over the app.
 */

export function SectionCard({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[2rem] border border-stone-200/80 bg-white/95 p-6 shadow-[0_24px_60px_-36px_rgba(34,24,16,0.55)] backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-700">{eyebrow}</p>
      <h2 className="mt-3 text-2xl font-semibold text-stone-900">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}
