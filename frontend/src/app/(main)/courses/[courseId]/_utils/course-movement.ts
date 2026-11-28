import type { CourseRouteCoordinate } from "@sopum-map/shared";

export type CourseLocationSample = CourseRouteCoordinate &
  Readonly<{ accuracyMeters: number }>;

const EARTH_RADIUS_METERS = 6_371_000;
const MAX_DIRECTION_ACCURACY_METERS = 25;
const MIN_DIRECTION_MOVEMENT_METERS = 6;
const DEGREES_TO_RADIANS = Math.PI / 180;

/** 위치 오차가 이동 방향을 계산하기에 충분히 작은지 확인합니다. */
export function isCourseLocationReliableForHeading({
  accuracyMeters,
}: CourseLocationSample): boolean {
  return (
    Number.isFinite(accuracyMeters) &&
    accuracyMeters >= 0 &&
    accuracyMeters <= MAX_DIRECTION_ACCURACY_METERS
  );
}

/** GPS 오차를 넘는 이동만 북쪽 기준 시계 방향 각도로 반환합니다. */
export function getCourseMovementHeading(
  from: CourseLocationSample,
  to: CourseLocationSample,
): number | undefined {
  if (
    !isCourseLocationReliableForHeading(from) ||
    !isCourseLocationReliableForHeading(to)
  ) {
    return undefined;
  }

  const firstLatitude = from.latitude * DEGREES_TO_RADIANS;
  const secondLatitude = to.latitude * DEGREES_TO_RADIANS;
  const longitudeDelta = (to.longitude - from.longitude) * DEGREES_TO_RADIANS;
  const haversine =
    Math.sin((secondLatitude - firstLatitude) / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;
  const distance =
    2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, haversine)));
  const minimumMovement = Math.max(
    MIN_DIRECTION_MOVEMENT_METERS,
    from.accuracyMeters,
    to.accuracyMeters,
  );

  if (!Number.isFinite(distance) || distance < minimumMovement) {
    return undefined;
  }

  const east = Math.sin(longitudeDelta) * Math.cos(secondLatitude);
  const north =
    Math.cos(firstLatitude) * Math.sin(secondLatitude) -
    Math.sin(firstLatitude) * Math.cos(secondLatitude) * Math.cos(longitudeDelta);

  return (Math.atan2(east, north) / DEGREES_TO_RADIANS + 360) % 360;
}
