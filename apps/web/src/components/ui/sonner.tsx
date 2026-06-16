"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/** App-wide toast surface (shadcn/ui wraps the `sonner` library). */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner position="top-right" richColors closeButton expand {...props} />
  );
}
