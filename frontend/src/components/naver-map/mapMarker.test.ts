import { describe, expect, it } from "vitest";

import { getCurrentLocationMarkerIcon, getMapMarkerIcon } from "./mapMarker";

describe("getMapMarkerIcon", () => {
  it("선택한 마커를 더 크게 표시합니다", () => {
    const selectedIcon = getMapMarkerIcon(true);
    const defaultIcon = getMapMarkerIcon(false);

    expect(selectedIcon.anchor).toEqual({ x: 19, y: 19 });
    expect(defaultIcon.anchor).toEqual({ x: 16, y: 16 });
    expect(selectedIcon.content).toContain("width:38px");
    expect(defaultIcon.content).toContain("width:32px");
  });
});

describe("getCurrentLocationMarkerIcon", () => {
  it("북쪽이 0도인 이동 방향만큼 화살표를 회전합니다", () => {
    const icon = getCurrentLocationMarkerIcon(90);

    expect(icon.content).toContain("rotate(90deg)");
    expect(icon.anchor).toEqual({ x: 9, y: 9 });
  });

  it("방향이 없거나 유효하지 않으면 현재 위치 점만 표시합니다", () => {
    expect(getCurrentLocationMarkerIcon().content).not.toContain("rotate(");
    expect(getCurrentLocationMarkerIcon(Number.NaN).content).not.toContain(
      "rotate(",
    );
  });
});
