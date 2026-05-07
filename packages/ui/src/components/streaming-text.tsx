"use client";
import { useEffect, useState } from "react";
import { cn } from "../lib/cn";

export function StreamingText({
  text,
  className,
  speed = 14,
}: {
  text: string;
  className?: string;
  speed?: number;
}) {
  const [visible, setVisible] = useState("");

  useEffect(() => {
    setVisible("");
    let index = 0;
    const interval = window.setInterval(() => {
      index += 1;
      setVisible(text.slice(0, index));
      if (index >= text.length) {
        window.clearInterval(interval);
      }
    }, speed);

    return () => window.clearInterval(interval);
  }, [speed, text]);

  return (
    <span className={cn("whitespace-pre-wrap", className)}>{visible}</span>
  );
}
