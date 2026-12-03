"use client";

/**
 * Lets something outside a chart (Ask AI, when a date in an answer is
 * clicked) point every time-axis chart on the page at a day: the chart
 * scrolls into view, zooms there if the day is off-screen, and draws a
 * dashed marker with the date.
 *
 *   pointChartsAt("2022-06-18")   // from anywhere
 *   useChartDatePointer(chartRef, containerRef, minDate, maxDate)   // in a chart
 */
import { useEffect, useSyncExternalStore, type RefObject } from "react";
import type { IChartApi, Logical, Time, UTCTimestamp } from "lightweight-charts";

const EVENT = "burrito:chart-date";
const DAY = 86_400;
/** Days shown either side of the date when the chart has to move to it. */
const WINDOW_DAYS = 240;

interface Pointing {
  date: string | null;
  /** Set by a chart that had the date and moved to it. */
  handled: boolean;
}

let targets = 0;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};

/** Point the page's charts at `date` (YYYY-MM-DD), or clear the marker with null. True if a chart took it. */
export function pointChartsAt(date: string | null): boolean {
  const detail: Pointing = { date, handled: false };
  window.dispatchEvent(new CustomEvent<Pointing>(EVENT, { detail }));
  return detail.handled;
}

/** Whether the page has a chart that can be pointed at a date. */
export function useHasDateCharts(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => targets > 0,
    () => false,
  );
}

const ts = (date: string) => (Date.parse(`${date}T00:00:00Z`) / 1000) as UTCTimestamp;

/**
 * Make a lightweight-charts time-axis chart answer `pointChartsAt`. `min` and
 * `max` are the first and last dates it plots; dates outside are ignored.
 * The container needs `position: relative` (`.chart-host` has it).
 */
export function useChartDatePointer(
  chartRef: RefObject<IChartApi | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  min: string,
  max: string,
) {
  useEffect(() => {
    if (!min || !max) return;
    targets++;
    subs.forEach((f) => f());

    let marker: HTMLDivElement | null = null;
    let raf = 0;
    let time: UTCTimestamp | null = null;

    const x = (): number | null => {
      const chart = chartRef.current;
      if (!chart || time === null) return null;
      const scale = chart.timeScale();
      const idx = scale.timeToIndex(time as Time, true);
      if (idx === null) return null;
      const c = scale.logicalToCoordinate(idx as unknown as Logical);
      if (c === null || c < 0 || c > scale.width()) return null;
      return c + chart.priceScale("left").width();
    };

    // The chart is rebuilt on theme and data changes, so the marker follows it
    // frame by frame instead of subscribing to one chart instance.
    const follow = () => {
      if (!marker) return;
      const c = x();
      marker.style.display = c === null ? "none" : "";
      if (c !== null) {
        marker.style.transform = `translateX(${Math.round(c)}px)`;
        const host = containerRef.current;
        marker.dataset.flip = host && c > host.clientWidth - 110 ? "1" : "";
      }
      raf = requestAnimationFrame(follow);
    };

    const clear = () => {
      cancelAnimationFrame(raf);
      marker?.remove();
      marker = null;
      time = null;
    };

    const onPoint = (e: Event) => {
      const detail = (e as CustomEvent<Pointing>).detail;
      const chart = chartRef.current;
      const host = containerRef.current;
      if (!detail.date) return clear();
      if (!chart || !host || detail.date < min || detail.date > max) return;
      clear();
      time = ts(detail.date);
      if (x() === null) {
        const span = WINDOW_DAYS * DAY;
        chart.timeScale().setVisibleRange({
          from: Math.max(time - span, ts(min)) as UTCTimestamp,
          to: Math.min(time + span, ts(max)) as UTCTimestamp,
        });
      }
      marker = document.createElement("div");
      marker.className = "chart-date-marker";
      marker.setAttribute("aria-hidden", "true");
      const label = document.createElement("span");
      label.textContent = detail.date;
      marker.append(label);
      host.append(marker);
      if (!detail.handled) host.scrollIntoView({ block: "nearest", behavior: "smooth" });
      detail.handled = true;
      raf = requestAnimationFrame(follow);
    };

    window.addEventListener(EVENT, onPoint);
    return () => {
      window.removeEventListener(EVENT, onPoint);
      clear();
      targets--;
      subs.forEach((f) => f());
    };
  }, [chartRef, containerRef, min, max]);
}
