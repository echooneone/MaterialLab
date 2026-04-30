"use client";

import { useEffect, useRef } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  delay?: 1 | 2 | 3 | 4 | 5 | 6;
  as?: "div" | "li" | "section" | "article" | "header" | "p" | "h1";
  once?: boolean;
};

export function Reveal({
  children,
  className = "",
  delay,
  as = "div",
  once = true,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            if (once) io.unobserve(entry.target);
          } else if (!once) {
            entry.target.classList.remove("is-visible");
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  const delayCls = delay ? ` reveal-delay-${delay}` : "";
  const cls = `reveal${delayCls} ${className}`.trim();

  const refProp = ref as unknown as React.Ref<HTMLElement>;
  switch (as) {
    case "li":
      return <li ref={refProp as React.Ref<HTMLLIElement>} className={cls}>{children}</li>;
    case "section":
      return <section ref={refProp as React.Ref<HTMLElement>} className={cls}>{children}</section>;
    case "article":
      return <article ref={refProp as React.Ref<HTMLElement>} className={cls}>{children}</article>;
    case "header":
      return <header ref={refProp as React.Ref<HTMLElement>} className={cls}>{children}</header>;
    case "p":
      return <p ref={refProp as React.Ref<HTMLParagraphElement>} className={cls}>{children}</p>;
    case "h1":
      return <h1 ref={refProp as React.Ref<HTMLHeadingElement>} className={cls}>{children}</h1>;
    default:
      return <div ref={ref} className={cls}>{children}</div>;
  }
}
