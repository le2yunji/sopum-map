import { describe, expect, it } from "vitest";

import { getCourseMovementHeading } from "./course-movement";

const start = { latitude: 37.54, longitude: 127.04, accuracyMeters: 6 };

describe("getCourseMovementHeading", () => {
  it.each([
    [{ latitude: 37.541, longitude: 127.04 }, 0],
    [{ latitude: 37.54, longitude: 127.041 }, 90],
    [{ latitude: 37.539, longitude: 127.04 }, 180],
    [{ latitude: 37.54, longitude: 127.039 }, 270],
  ])("북쪽을 기준으로 이동 방향을 반환한다 (%o)", (coordinate, bearing) => {
    expect(
      getCourseMovementHeading(start, { ...coordinate, accuracyMeters: 6 }),
    ).toBeCloseTo(bearing, 1);
  });

  it("같은 위치와 위치 오차보다 작은 이동은 방향으로 표시하지 않는다", () => {
    expect(getCourseMovementHeading(start, start)).toBeUndefined();
    expect(
      getCourseMovementHeading(start, {
        ...start,
        latitude: 37.54005,
        accuracyMeters: 12,
      }),
    ).toBeUndefined();
  });

  it("두 위치 중 하나의 정확도가 낮으면 방향으로 표시하지 않는다", () => {
    const destination = { ...start, latitude: 37.541 };
    expect(
      getCourseMovementHeading({ ...start, accuracyMeters: 35 }, destination),
    ).toBeUndefined();
    expect(
      getCourseMovementHeading(start, { ...destination, accuracyMeters: 35 }),
    ).toBeUndefined();
  });
});
