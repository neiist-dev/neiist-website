"use client";

import { useEffect, useRef } from "react";
import { createCloud } from "@/lib/ticketCode";

export default function TicketPassCanvas({
  value,
  isValidated = false,
  className,
}: {
  value: string;
  isValidated?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cloudRef = useRef<ReturnType<typeof createCloud>>(null);
  const rafRef = useRef(0);

  const startLoop = (cloud: NonNullable<ReturnType<typeof createCloud>>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const t0 = performance.now();
    const loop = (now: number) => {
      const size = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
      if (canvas.width !== size && size > 0) canvas.width = canvas.height = size;
      const done = size > 0 ? cloud.frame(ctx, size, (now - t0) / 1000) : false;
      if (!done) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    const cloud = (cloudRef.current = createCloud(value, isValidated));
    startLoop(cloud);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [value, isValidated]);

  const handleRestart = () => {
    const cloud = cloudRef.current;
    if (!cloud) return;
    cloud.restart();
    startLoop(cloud);
  };

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block" }}
      role="img"
      aria-label={`QR code for ${value}`}
      onClick={handleRestart}
    />
  );
}
