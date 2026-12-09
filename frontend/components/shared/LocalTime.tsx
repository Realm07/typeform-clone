"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/format";

interface LocalTimeProps {
  isoDate: string | null;
}

export function LocalTime({ isoDate }: LocalTimeProps) {
  const [label, setLabel] = useState("—");

  useEffect(() => {
    setLabel(formatDateTime(isoDate));
  }, [isoDate]);

  return (
    <time dateTime={isoDate || undefined} suppressHydrationWarning>
      {label}
    </time>
  );
}
