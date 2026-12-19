import type { ReactNode } from "react";
import ControllerFrame from "./ControllerFrame";

interface Props {
  title: string;
  icon: string;
  tone: string;
  status: string;
  heading: string;
  message: string;
  children?: ReactNode;
}

/** Big icon on the left, what happened and what to do on the right. */
export default function StatusLayout({ title, icon, tone, status, heading, message, children }: Props) {
  return (
    <ControllerFrame title={title}>
      <div className="grid h-full grid-cols-[2fr_3fr] items-center gap-6">
        <div aria-hidden className="flex h-full items-center justify-center rounded-2xl bg-recess">
          <span className={`flex size-32 items-center justify-center rounded-full border-4 border-current text-6xl ${tone}`}>
            {icon}
          </span>
        </div>
        <div className="flex flex-col items-start gap-3">
          <span className={`rounded-lg bg-pill px-3 py-1 text-xs font-bold uppercase ${tone}`}>{status}</span>
          <h2 className="text-2xl font-bold uppercase">{heading}</h2>
          <p role="status" className="text-sm text-muted">{message}</p>
          {children}
        </div>
      </div>
    </ControllerFrame>
  );
}
