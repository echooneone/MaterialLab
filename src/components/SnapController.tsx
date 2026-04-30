"use client";

import { useEffect } from "react";

/**
 * Direction-aware section snap with intent-based gestures and a custom
 * easing tween for a buttery, deliberate feel.
 *
 * Key ideas:
 *  - Wheel events are accumulated into a short "gesture" window. We only act
 *    once the user clearly meant to flip pages (sufficient delta + at edge),
 *    not on every tiny wheel tick.
 *  - The actual scroll is driven by requestAnimationFrame with an
 *    ease-out-quart curve, so the motion has weight and a confident
 *    deceleration — far smoother than browser-default smooth scroll.
 *  - During the tween, all input is parked. After it completes, a short
 *    settle window absorbs trackpad inertia tails so we don't immediately
 *    chain into another snap.
 *  - Short panels still require a deliberate second push to release control,
 *    so a single misfired scroll never skips an entire page.
 */
export function SnapController() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const NAV_OFFSET = 56;
    const EDGE_TOLERANCE = 6;
    const WHEEL_GESTURE_THRESHOLD = 28;
    const WHEEL_IDLE_MS = 90;
    const SETTLE_AFTER_TWEEN = 0;
    const SHORT_PAGE_REPEAT_WINDOW = 600;

    let animating = false;
    let settleUntil = 0;
    let pendingDir: 1 | -1 | 0 = 0;
    let pendingAt = 0;

    let wheelAccum = 0;
    let wheelIdleTimer: number | undefined;
    let wheelLastDir: 1 | -1 | 0 = 0;

    const easeOutQuart = (t: number) => t;

    const getSections = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".snap-section"));

    const currentIndex = (sections: HTMLElement[]) => {
      const probe = window.scrollY + NAV_OFFSET + 4;
      let idx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= probe) idx = i;
      }
      return idx;
    };

    const tweenTo = (targetY: number) => {
      // Instant jump — no easing, no animation tail.
      animating = true;
      window.scrollTo(0, targetY);
      animating = false;
      settleUntil = performance.now() + SETTLE_AFTER_TWEEN;
      wheelAccum = 0;
      wheelLastDir = 0;
    };

    const resetState = () => {
      animating = false;
      settleUntil = 0;
      pendingDir = 0;
      pendingAt = 0;
      wheelAccum = 0;
      wheelLastDir = 0;
      window.clearTimeout(wheelIdleTimer);
    };

    const tryDirection = (dir: 1 | -1) => {
      if (animating) return false;
      if (performance.now() < settleUntil) return false;

      const sections = getSections();
      if (sections.length < 2) return false;

      const cur = currentIndex(sections);
      const target = sections[cur + dir];
      if (!target) {
        pendingDir = 0;
        return false;
      }

      const curEl = sections[cur];
      const viewTop = window.scrollY + NAV_OFFSET;
      const viewBottom = window.scrollY + window.innerHeight;
      const sectionStart = curEl.offsetTop;
      const sectionEnd = sectionStart + curEl.offsetHeight;
      const usableViewport = window.innerHeight - NAV_OFFSET;
      const isShort = curEl.offsetHeight <= usableViewport + 8;

      const docMax = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      // Edge gating
      if (dir === 1) {
        const atDocEnd = window.scrollY >= docMax - EDGE_TOLERANCE;
        if (viewBottom < sectionEnd - EDGE_TOLERANCE && !atDocEnd) {
          pendingDir = 0;
          return false;
        }
      } else {
        if (viewTop > sectionStart + EDGE_TOLERANCE) {
          pendingDir = 0;
          return false;
        }
      }

      // Short panels need a deliberate second push within a window.
      if (isShort) {
        const now = performance.now();
        if (
          pendingDir === dir &&
          now - pendingAt <= SHORT_PAGE_REPEAT_WINDOW
        ) {
          pendingDir = 0;
        } else {
          pendingDir = dir;
          pendingAt = now;
          return false;
        }
      } else {
        pendingDir = 0;
      }

      const targetY = Math.max(0, target.offsetTop - NAV_OFFSET);
      tweenTo(targetY);
      return true;
    };

    const flushWheelGesture = () => {
      const dir: 1 | -1 | 0 =
        Math.abs(wheelAccum) >= WHEEL_GESTURE_THRESHOLD
          ? wheelAccum > 0
            ? 1
            : -1
          : 0;
      wheelAccum = 0;
      wheelLastDir = 0;
      if (dir === 0) return;
      tryDirection(dir);
    };

    const isInNoSnap = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el || !(el as Element).closest) return false;
      return !!(el as Element).closest("[data-no-snap]");
    };

    const onWheel = (e: WheelEvent) => {
      if (isInNoSnap(e.target)) {
        // Inside a scrollable widget (e.g. search dropdown). Let it scroll natively.
        wheelAccum = 0;
        wheelLastDir = 0;
        window.clearTimeout(wheelIdleTimer);
        return;
      }
      if (animating || performance.now() < settleUntil) {
        // Drop residual inertia events outright so trackpad tails can't queue
        // up another snap.
        wheelAccum = 0;
        wheelLastDir = 0;
        window.clearTimeout(wheelIdleTimer);
        return;
      }
      const dy = e.deltaY;
      if (Math.abs(dy) < 1) return;

      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      // If direction reverses mid-gesture, restart accumulation.
      if (wheelLastDir !== 0 && wheelLastDir !== dir) {
        wheelAccum = 0;
      }
      wheelLastDir = dir;
      wheelAccum += dy;

      window.clearTimeout(wheelIdleTimer);
      // Try eagerly once threshold is crossed so big flicks feel instant.
      if (Math.abs(wheelAccum) >= WHEEL_GESTURE_THRESHOLD) {
        const fired = tryDirection(dir);
        if (fired) {
          wheelAccum = 0;
          wheelLastDir = 0;
          return;
        }
      }
      wheelIdleTimer = window.setTimeout(flushWheelGesture, WHEEL_IDLE_MS);
    };

    let touchStartY = 0;
    let touchStartT = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (animating) return;
      if (isInNoSnap(e.target)) {
        touchStartT = 0;
        return;
      }
      touchStartY = e.touches[0]?.clientY ?? 0;
      touchStartT = performance.now();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (animating || performance.now() < settleUntil) return;
      if (touchStartT === 0) return;
      if (isInNoSnap(e.target)) return;
      const endY = e.changedTouches[0]?.clientY ?? 0;
      const dy = touchStartY - endY;
      const dt = performance.now() - touchStartT;
      if (Math.abs(dy) < 50 || dt > 600) return;
      tryDirection(dy > 0 ? 1 : -1);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "PageDown") {
        e.preventDefault();
        tryDirection(1);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        tryDirection(-1);
      }
    };

    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resetState, 120);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      window.clearTimeout(wheelIdleTimer);
      window.clearTimeout(resizeTimer);
    };
  }, []);

  return null;
}
