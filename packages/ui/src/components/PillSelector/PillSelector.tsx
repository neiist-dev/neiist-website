"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import styles from "./PillSelector.module.css";
import { cn } from "../../utils/cn";
import { useControllableState } from "../../utils/useControllableState";
import { useMergedRef } from "../../utils/useMergedRef";

export interface PillSelectorOption {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface PillSelectorProps extends Omit<React.ComponentPropsWithRef<"div">, "onChange"> {
  options: PillSelectorOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (_id: string) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

interface PillBox {
  x: number;
  width: number;
}

export function PillSelector({
  options,
  value,
  defaultValue,
  onChange,
  size = "md",
  fullWidth = false,
  className,
  ref,
  ...props
}: PillSelectorProps) {
  const [selectedId, setSelectedId] = useControllableState({
    prop: value,
    defaultProp: defaultValue ?? options.find((opt) => !opt.disabled)?.id ?? "",
    onChange,
  });

  const trackRef = useRef<HTMLDivElement>(null);
  const itemMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    originX: number;
    pillW: number;
    minX: number;
    maxX: number;
    active: boolean;
  } | null>(null);

  const [pill, setPill] = useState<PillBox | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const measure = useCallback((id: string | undefined): PillBox | null => {
    if (!id) return null;
    const el = itemMapRef.current.get(id);
    return el ? { x: el.offsetLeft, width: el.offsetWidth } : null;
  }, []);

  useLayoutEffect(() => {
    if (!isDragging) setPill(measure(selectedId));
  }, [selectedId, isDragging, measure, options, size, fullWidth]);

  const nearestOption = useCallback(
    (centerX: number): PillSelectorOption | null => {
      let best: { opt: PillSelectorOption; dist: number } | null = null;
      for (const opt of options) {
        if (opt.disabled) continue;
        const el = itemMapRef.current.get(opt.id);
        if (!el) continue;
        const dist = Math.abs(centerX - (el.offsetLeft + el.offsetWidth / 2));
        if (!best || dist < best.dist) best = { opt, dist };
      }
      return best?.opt ?? null;
    },
    [options]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !trackRef.current) return;
    const enabled = options.filter((o) => !o.disabled && itemMapRef.current.has(o.id));
    const current = pill ?? measure(selectedId);
    if (enabled.length < 2 || !current) return;

    const first = itemMapRef.current.get(enabled[0].id)!;
    const last = itemMapRef.current.get(enabled[enabled.length - 1].id)!;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      originX: current.x,
      pillW: current.width,
      minX: first.offsetLeft,
      maxX: last.offsetLeft + last.offsetWidth - current.width,
      active: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;

    const dx = e.clientX - drag.startX;
    if (!drag.active) {
      if (Math.abs(dx) < 4) return;
      drag.active = true;
      setIsDragging(true);
      trackRef.current?.setPointerCapture(e.pointerId);
    }

    const x = Math.max(drag.minX, Math.min(drag.maxX, drag.originX + dx));
    const target = nearestOption(x + drag.pillW / 2);
    const targetW = target
      ? (itemMapRef.current.get(target.id)?.offsetWidth ?? drag.pillW)
      : drag.pillW;

    setDragTargetId(target?.id ?? null);
    setPill({ x, width: targetW });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    dragRef.current = null;

    if (!drag.active) return;
    if (trackRef.current?.hasPointerCapture(e.pointerId))
      trackRef.current.releasePointerCapture(e.pointerId);

    const nextId = dragTargetId;
    setIsDragging(false);
    setDragTargetId(null);

    if (nextId && nextId !== selectedId) {
      setSelectedId(nextId);
    } else {
      setPill(measure(selectedId));
    }
  };

  const highlightedId = isDragging ? (dragTargetId ?? selectedId) : selectedId;

  const mergedRef = useMergedRef(trackRef, ref);

  return (
    <div
      ref={mergedRef}
      role="radiogroup"
      className={cn(
        styles.pillSelector,
        styles[`size-${size}`],
        fullWidth && styles.fullWidth,
        className
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      {...props}>
      <span
        aria-hidden="true"
        className={styles.indicator}
        data-dragging={isDragging || undefined}
        data-visible={pill !== null || undefined}
        style={
          pill
            ? {
                transform: `translate3d(${pill.x}px, 0, 0)`,
                inlineSize: `${pill.width}px`,
              }
            : undefined
        }
      />
      {options.map((opt) => {
        const isSelected = selectedId === opt.id;
        const isHighlighted = highlightedId === opt.id;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              if (el) itemMapRef.current.set(opt.id, el);
              else itemMapRef.current.delete(opt.id);
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={opt.disabled}
            className={cn(
              styles.option,
              isHighlighted && styles.active,
              fullWidth && styles.optionFill
            )}
            onClick={() => {
              if (!opt.disabled && !dragRef.current?.active) setSelectedId(opt.id);
            }}>
            {opt.icon && <span className={styles.icon}>{opt.icon}</span>}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
