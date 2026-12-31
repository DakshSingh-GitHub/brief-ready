"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface CustomSelectProps<T extends string> {
  id?: string;
  ariaLabel?: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (next: T) => void;
  disabled?: boolean;
  fullWidth?: boolean;
  minWidthClass?: string;
  size?: "sm" | "md";
}

export function CustomSelect<T extends string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  disabled = false,
  fullWidth = false,
  minWidthClass = "min-w-[172px]",
  size = "sm",
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function openMenu() {
    if (disabled) return;
    const idx = Math.max(0, options.findIndex((o) => o.value === value));
    setActiveIndex(idx);
    setOpen(true);
  }

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openMenu();
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const chosen = options[activeIndex];
      if (chosen) {
        onChange(chosen.value);
      }
      setOpen(false);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  const heightClass = size === "md" ? "h-10 text-[14px]" : "h-9 text-[13px]";

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? "w-full" : "inline-block"}`}
    >
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={`flex items-center justify-between gap-2.5 rounded-[10px] border px-3 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${heightClass} ${
          fullWidth ? "w-full" : minWidthClass
        }`}
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: open ? "var(--accent)" : "var(--border-hairline)",
          color: "var(--text-primary)",
        }}
      >
        <span className="truncate">{selected?.label ?? "Select"}</span>
        <ChevronDown
          size={15}
          strokeWidth={1.5}
          className="shrink-0 transition-transform duration-150"
          style={{
            color: "var(--text-muted)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute left-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-[12px] border p-1 ${
            fullWidth ? "w-full" : "min-w-[210px] max-w-[280px]"
          }`}
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-hairline)",
            boxShadow: "var(--shadow-popover)",
          }}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isFocused = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-[13px] transition-colors"
                style={{
                  backgroundColor: isSelected
                    ? "var(--accent-soft)"
                    : isFocused
                    ? "var(--bg-raised)"
                    : "transparent",
                  color: isSelected ? "var(--accent)" : "var(--text-primary)",
                }}
              >
                <div className="min-w-0">
                  <span className={`block truncate ${isSelected ? "font-medium" : "font-normal"}`}>
                    {opt.label}
                  </span>
                  {opt.description && (
                    <span
                      className="mt-0.5 block truncate text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {opt.description}
                    </span>
                  )}
                </div>
                {isSelected && (
                  <Check size={14} strokeWidth={1.75} className="shrink-0" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
