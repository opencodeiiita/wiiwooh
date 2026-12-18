export default function RotateOverlay() {
  return (
    <div className="flex flex-1 items-center justify-center p-3">
      <div className="w-full max-w-sm bg-surface rounded-2xl border border-accent p-4 text-center">

        <p className="text-accent font-bold mb-4">
          wiiwooh
        </p>

        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-4 mb-4"
        >
          <div className="w-12 h-20 border-4 border-muted rounded-xl" />

          <span className="text-[#14D9B5] text-4xl">
            ↻
          </span>

          <div className="w-20 h-12 border-4 border-white rounded-xl" />
        </div>

        <h1 className="text-2xl font-bold mb-2">
          ROTATE YOUR PHONE
        </h1>

        <p className="text-muted">
          Hold sideways like a controller.
        </p>

      </div>
    </div>
  );
}