"use client";

import { useEffect, useState } from "react";

import {
  getCourseMovementHeading,
  isCourseLocationReliableForHeading,
  type CourseLocationSample,
} from "../_utils/course-movement";

export type CourseLiveLocation = CourseLocationSample &
  Readonly<{ headingDegrees?: number }>;

type TimedLocation = CourseLocationSample & Readonly<{ timestamp: number }>;

const POSITION_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10_000,
  maximumAge: 0,
} satisfies PositionOptions;
const MAX_DIRECTION_SAMPLE_AGE_MS = 20_000;
const DIRECTION_DISPLAY_MS = 7_000;
const PERMISSION_DENIED = 1;
const POSITION_TIMEOUT = 3;

/** 위치 권한과 위치 확인 오류를 구분해 다시 시도할 수 있게 안내합니다. */
function getLocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === PERMISSION_DENIED) {
    return "브라우저 설정에서 위치 권한을 허용해 주세요.";
  }

  if (error.code === POSITION_TIMEOUT) {
    return "위치 확인 시간이 초과되었습니다. 다시 시도해 주세요.";
  }

  return "현재 위치를 확인하지 못했습니다. 다시 시도해 주세요.";
}

/** 코스 화면을 보는 동안에만 위치를 감시하고 실제 이동 방향을 계산합니다. */
export function useCourseLiveLocation() {
  const [isTracking, setIsTracking] = useState(false);
  const [location, setLocation] = useState<CourseLiveLocation>();
  const [errorMessage, setErrorMessage] = useState<string>();

  /** 사용자 동작으로만 브라우저의 위치 권한을 요청합니다. */
  const start = () => {
    if (!navigator.geolocation) {
      setErrorMessage("이 브라우저에서는 현재 위치를 표시할 수 없습니다.");
      return;
    }

    setErrorMessage(undefined);
    setLocation(undefined);
    setIsTracking(true);
  };

  /** 위치 표시를 끄면 지도에 남은 위치와 방향도 함께 지웁니다. */
  const stop = () => {
    setIsTracking(false);
    setLocation(undefined);
    setErrorMessage(undefined);
  };

  useEffect(() => {
    if (!isTracking) {
      return;
    }

    const geolocation = navigator.geolocation;
    let cancelWatch: (() => void) | undefined;
    let anchor: TimedLocation | undefined;
    let latestTimestamp = Number.NEGATIVE_INFINITY;
    let headingDegrees: number | undefined;
    let headingTimer: number | undefined;

    /** 마지막 방향 표시의 유효 시간을 종료합니다. */
    const clearDirection = () => {
      window.clearTimeout(headingTimer);
      headingDegrees = undefined;
    };

    /** 위치 감시와 이전 위치의 비교 기준을 함께 정리합니다. */
    const stopWatching = () => {
      cancelWatch?.();
      cancelWatch = undefined;
      anchor = undefined;
      latestTimestamp = Number.NEGATIVE_INFINITY;
      clearDirection();
    };

    /** 충분히 이동한 위치끼리 비교해 저속 이동도 방향에 반영합니다. */
    const updateLocation = ({ coords, timestamp }: GeolocationPosition) => {
      if (timestamp < latestTimestamp) {
        return;
      }
      latestTimestamp = timestamp;

      const sample = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyMeters: coords.accuracy,
        timestamp,
      };

      if (!isCourseLocationReliableForHeading(sample)) {
        anchor = undefined;
        clearDirection();
      } else if (
        !anchor ||
        timestamp - anchor.timestamp > MAX_DIRECTION_SAMPLE_AGE_MS
      ) {
        anchor = sample;
      } else {
        const nextHeading = getCourseMovementHeading(anchor, sample);

        if (nextHeading !== undefined) {
          anchor = sample;
          clearDirection();
          headingDegrees = nextHeading;
          headingTimer = window.setTimeout(() => {
            headingDegrees = undefined;
            setLocation((current) =>
              current ? { ...current, headingDegrees: undefined } : current,
            );
          }, DIRECTION_DISPLAY_MS);
        }
      }

      setLocation({
        latitude: sample.latitude,
        longitude: sample.longitude,
        accuracyMeters: sample.accuracyMeters,
        headingDegrees,
      });
    };

    /** 화면이 보일 때만 위치 감시를 하나 등록합니다. */
    const startWatching = () => {
      if (cancelWatch || document.visibilityState !== "visible") {
        return;
      }

      let active = true;
      const watchId = geolocation.watchPosition(
        (position) => {
          if (active) updateLocation(position);
        },
        (error) => {
          if (!active) return;

          stopWatching();
          setErrorMessage(getLocationErrorMessage(error));
          setIsTracking(false);
          setLocation(undefined);
        },
        POSITION_OPTIONS,
      );

      cancelWatch = () => {
        active = false;
        geolocation.clearWatch(watchId);
      };
    };

    /** 숨긴 화면의 감시를 중단하고 돌아오면 새 위치부터 받습니다. */
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startWatching();
        return;
      }

      stopWatching();
      setLocation(undefined);
    };

    startWatching();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopWatching();
    };
  }, [isTracking]);

  return {
    location: isTracking ? location : undefined,
    isTracking,
    isLocating: isTracking && !location,
    errorMessage,
    start,
    stop,
  };
}
