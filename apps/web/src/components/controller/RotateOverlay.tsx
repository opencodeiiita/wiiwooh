/** Covers the screen while the phone is upright. CSS only, so no orientation listeners. */
export default function RotateOverlay() {
  return (
    <div role="alert" className="fixed inset-0 z-50 hidden flex-col items-center justify-center gap-6 bg-bg p-8 text-center portrait:flex">
      <span aria-hidden className="rotate-90 rounded-2xl border-4 border-accent px-5 py-10" />
      <h2 className="text-2xl font-bold uppercase">Rotate your phone</h2>
      <p className="text-sm text-muted">The controller works sideways.</p>
    </div>
  );
}
