"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function ImageModal({ src, alt }: { src: string; alt: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const close = () => router.back();

  useEffect(() => {
    closeButtonRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.getElementById("product-image-trigger")?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Powiększone zdjęcie: ${alt}`}
      onClick={close}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="relative aspect-[4/3] w-[min(90vw,700px)]"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          aria-label="Zamknij powiększone zdjęcie"
          className="absolute -top-10 right-0 rounded border border-gray-300 bg-white px-3 py-1 text-sm"
        >
          Zamknij ✕
        </button>
        <Image src={src} alt={alt} fill sizes="90vw" unoptimized />
      </div>
    </div>
  );
}
