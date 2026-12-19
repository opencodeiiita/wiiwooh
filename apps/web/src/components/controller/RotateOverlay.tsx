/**
 * Full-screen overlay shown when the device is held in portrait.
 * The controller UI is landscape-only (844x390 / 667x375).
 */
export default function RotateOverlay() {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-[#0D1117] px-8 text-center">
      <div className="animate-bounce text-6xl">📱</div>
      <h1 className="text-xl font-bold text-white">Rotate your phone</h1>
      <p className="max-w-xs text-sm text-[#7D859E]">
        wiiwooh is played sideways — turn your device to landscape to continue.
      </p>
      <div className="mt-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#5B4BFF] text-3xl">
        ↻
      </div>
    </div>
  );
}
