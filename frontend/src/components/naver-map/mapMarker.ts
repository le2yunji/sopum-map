/** 선택 상태를 크기 차이로 구분하는 네이버 지도 마커 아이콘을 만듭니다. */
export function getMapMarkerIcon(isSelected: boolean): naver.maps.HtmlIcon {
  const size = isSelected ? 38 : 32;
  const anchor = size / 2;

  return {
    content: `
    <span aria-hidden="true" style="display:grid;place-items:center;width:${size}px;height:${size}px;border:2px solid #dde5a9;border-radius:999px;background:#fff;color:#5d9c3e;font-size:18px;box-shadow:0 3px 8px rgba(0,0,0,.18)">
        <img
          src="/images/icons/clover.webp"
          alt=""
          style="
            width:${isSelected ? 22 : 18}px;
            height:${isSelected ? 22 : 18}px;
            object-fit:contain;
          "
        />
    </span>`,
    anchor: { x: anchor, y: anchor },
  };
}

const CURRENT_LOCATION_COLOR = "#2563eb";

/** 방향이 확인된 경우에만 현재 위치 점 바깥에 회전하는 화살표를 만듭니다. */
function getMovementDirectionArrow(headingDegrees?: number): string {
  if (headingDegrees === undefined || !Number.isFinite(headingDegrees)) {
    return "";
  }

  const rotation = Math.round(((headingDegrees % 360) + 360) % 360);

  return `
    <span style="position:absolute;inset:0;transform:rotate(${rotation}deg)">
      <span
        style="
          position:absolute;
          left:50%;
          top:-14px;
          transform:translateX(-50%);
          color:${CURRENT_LOCATION_COLOR};
          font-size:14px;
          line-height:1;
          filter:drop-shadow(0 0 2px white);
        "
      >▲</span>
    </span>`;
}

/** 현재 위치 점과 확인된 이동 방향을 하나의 지도 마커로 표시합니다. */
export function getCurrentLocationMarkerIcon(
  headingDegrees?: number,
): naver.maps.HtmlIcon {
  return {
    content: `
      <span
        aria-hidden="true"
        style="
          display:block;
          position:relative;
          width:18px;
          height:18px;
          border:3px solid white;
          border-radius:999px;
          background:${CURRENT_LOCATION_COLOR};
          box-shadow:0 2px 8px rgba(0,0,0,.28);
        "
      >${getMovementDirectionArrow(headingDegrees)}</span>
    `,
    anchor: {
      x: 9,
      y: 9,
    },
  };
}
