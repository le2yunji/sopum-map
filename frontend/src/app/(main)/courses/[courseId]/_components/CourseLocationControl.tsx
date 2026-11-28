"use client";

import { CurrentLocationIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";

import { COLLAPSED_HEIGHT } from "../_hooks/courseVisitOrderSheet";

type Props = Readonly<{
  isTracking: boolean;
  isLocating: boolean;
  errorMessage?: string;
  onToggle: () => void;
}>;

/** 방문 순서 시트 위에 위치 표시 버튼과 상태 안내를 둡니다. */
export function CourseLocationControl({
  isTracking,
  isLocating,
  errorMessage,
  onToggle,
}: Props) {
  const label = isTracking ? "내 위치 숨기기" : "내 위치 표시";

  return (
    <div
      className="pointer-events-none absolute inset-x-4 z-10 flex items-end gap-2"
      style={{ bottom: COLLAPSED_HEIGHT + 12 }}
    >
      <Button
        type="button"
        iconOnly
        size="small"
        variant={isTracking ? "secondary" : "outline"}
        aria-label={label}
        title={label}
        onClick={onToggle}
        className="pointer-events-auto shadow-card"
      >
        <CurrentLocationIcon aria-hidden="true" />
      </Button>

      {isLocating ? (
        <p
          role="status"
          className="self-center rounded-control bg-white px-3 py-2 text-12 text-fg-secondary shadow-card"
        >
          현재 위치를 확인하는 중입니다.
        </p>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="self-center rounded-control bg-white px-3 py-2 text-12 text-fg-secondary shadow-card"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
