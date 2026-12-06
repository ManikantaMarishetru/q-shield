interface GridCrosshairProps {
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

const POSITION_CLASSES: Record<GridCrosshairProps["position"], string> = {
  "top-left": "-top-[7px] -left-[5px]",
  "top-right": "-top-[7px] -right-[5px]",
  "bottom-left": "-bottom-[7px] -left-[5px]",
  "bottom-right": "-bottom-[7px] -right-[5px]",
};

export function GridCrosshair({ position }: GridCrosshairProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 select-none font-mono text-[11px] leading-none text-zinc-600 ${POSITION_CLASSES[position]}`}
    >
      +
    </span>
  );
}
