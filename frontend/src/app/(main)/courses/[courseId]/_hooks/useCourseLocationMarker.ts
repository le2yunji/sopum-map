"use client";

import { useEffect, useRef, type RefObject } from "react";

import {
  getCurrentLocationMarkerIcon,
  type MapSdkState,
} from "@/components/naver-map";

import type { CourseLiveLocation } from "./useCourseLiveLocation";

const CURRENT_LOCATION_Z_INDEX = 1_000;

/** 지도와 코스 선을 유지하면서 현재 위치 마커만 갱신합니다. */
export function useCourseLocationMarker(
  mapRef: RefObject<naver.maps.Map | null>,
  sdkState: MapSdkState,
  location: CourseLiveLocation | undefined,
  isTracking: boolean,
) {
  const markerRef = useRef<naver.maps.Marker | null>(null);
  const hasCenteredRef = useRef(false);
  const previousHeadingRef = useRef<number | undefined>(undefined);
  const { latitude, longitude, headingDegrees } = location ?? {};

  useEffect(() => {
    if (!isTracking) {
      hasCenteredRef.current = false;
    }

    const map = mapRef.current;

    if (
      !map ||
      sdkState !== "ready" ||
      latitude === undefined ||
      longitude === undefined
    ) {
      markerRef.current?.setMap(null);
      markerRef.current = null;
      previousHeadingRef.current = undefined;
      return;
    }

    const position = new naver.maps.LatLng(latitude, longitude);
    const marker = markerRef.current;

    if (marker) {
      marker.setPosition(position);
      if (previousHeadingRef.current !== headingDegrees) {
        marker.setIcon(getCurrentLocationMarkerIcon(headingDegrees));
      }
    } else {
      markerRef.current = new naver.maps.Marker({
        map,
        position,
        title: "현재 위치",
        zIndex: CURRENT_LOCATION_Z_INDEX,
        icon: getCurrentLocationMarkerIcon(headingDegrees),
      });
    }
    previousHeadingRef.current = headingDegrees;

    if (!hasCenteredRef.current) {
      map.panTo(position);
      hasCenteredRef.current = true;
    }
  }, [mapRef, sdkState, latitude, longitude, headingDegrees, isTracking]);

  useEffect(
    () => () => {
      markerRef.current?.setMap(null);
      markerRef.current = null;
      hasCenteredRef.current = false;
    },
    [],
  );
}
