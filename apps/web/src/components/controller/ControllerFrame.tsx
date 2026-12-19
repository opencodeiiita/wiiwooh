import type { ReactNode } from "react";

/**
 * Landscape phone shell shared by all controller screens.
 * Targets the 844x390 reference canvas but flexes down to 667x375.
 */
export default function ControllerFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-[#0D1117]">
      <div className="relative h-full w-full overflow-hidden bg-[#121526]">
        <div className="pointer-events-none absolute inset-0 rounded-none shadow-[inset_0_0_0_1px_#232842]" />
        {children}
      </div>
    </div>
  );
}
