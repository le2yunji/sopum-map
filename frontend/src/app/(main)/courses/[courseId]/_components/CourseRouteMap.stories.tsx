import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { CourseRouteCoordinate } from "@sopum-map/shared";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { CourseRouteMap } from "./CourseRouteMap";

const firstFix = { latitude: 37.544, longitude: 127.037 };
const nextFix = { latitude: 37.544, longitude: 127.0372 };
const coursePath = [firstFix, { latitude: 37.545, longitude: 127.038 }];

const panTo = fn();
const clearWatch = fn();
const watchPosition = fn<(onPosition: PositionCallback) => number>(() => 1);
type MarkerState = {
  position: CourseRouteCoordinate;
  icon: naver.maps.HtmlIcon;
};
let currentMarker: MarkerState | undefined;
let renderedPath: readonly CourseRouteCoordinate[];

class MarkerFake {
  private readonly state: MarkerState;

  constructor({ position, icon }: {
    position: CourseRouteCoordinate;
    icon: naver.maps.HtmlIcon;
  }) {
    this.state = { position, icon };
    currentMarker = this.state;
  }

  setPosition(position: CourseRouteCoordinate) {
    this.state.position = position;
  }

  setIcon(icon: naver.maps.HtmlIcon) {
    this.state.icon = icon;
  }

  setMap(map: unknown) {
    if (map === null) currentMarker = undefined;
  }
}

/** 네이버 지도 스크립트와 기기 위치만 테스트 대역으로 교체합니다. */
function installMapAndLocationFakes() {
  const naverDescriptor = Object.getOwnPropertyDescriptor(window, "naver");
  const geoDescriptor = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  const append = document.body.appendChild;

  currentMarker = undefined;
  renderedPath = [];
  panTo.mockClear();
  watchPosition.mockClear();
  clearWatch.mockClear();

  Object.defineProperty(window, "naver", {
    configurable: true,
    value: {
      maps: {
        Map: class {
          fitBounds() {}
          destroy() {}
          panTo = panTo;
        },
        Polyline: class {
          setPath(path: readonly CourseRouteCoordinate[]) {
            renderedPath = path;
          }
          setMap() {}
        },
        Marker: MarkerFake,
        LatLng: class {
          constructor(public latitude: number, public longitude: number) {}
        },
        LatLngBounds: class {
          extend() {}
        },
        Position: { BOTTOM_RIGHT: 0 },
      },
    },
  });

  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      watchPosition,
      clearWatch,
      getCurrentPosition: fn(),
    } satisfies Geolocation,
  });

  document.body.appendChild = function <T extends Node>(node: T): T {
    if (
      node instanceof HTMLScriptElement &&
      node.src.startsWith("https://oapi.map.naver.com/openapi/v3/maps.js")
    ) {
      queueMicrotask(() => node.dispatchEvent(new Event("load")));
      return node;
    }
    return append.call(document.body, node) as T;
  };

  return () => {
    Reflect.deleteProperty(document.body, "appendChild");
    if (naverDescriptor) Object.defineProperty(window, "naver", naverDescriptor);
    else Reflect.deleteProperty(window, "naver");
    if (geoDescriptor) Object.defineProperty(navigator, "geolocation", geoDescriptor);
    else Reflect.deleteProperty(navigator, "geolocation");
  };
}

/** 브라우저가 위치를 한 번 갱신한 상황을 전달합니다. */
function emitPosition(coordinate: CourseRouteCoordinate, accuracy = 5) {
  const [onPosition] = watchPosition.mock.calls[0] ?? [];
  if (!onPosition) throw new Error("등록된 위치 감시가 없습니다.");

  onPosition({
    coords: {
      ...coordinate,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: Date.now(),
    toJSON: () => ({}),
  });
}

const meta = {
  title: "Pages/CourseRouteMap",
  component: CourseRouteMap,
  decorators: [
    (Story) => (
      <section aria-label="코스 지도 테스트 화면" className="relative h-[560px]">
        <Story />
      </section>
    ),
  ],
  args: {
    mapClientId: "course-location-story",
    shops: [],
    walkingRoute: {
      coordinates: coursePath,
      totalDistanceMeters: 160,
      totalDurationSeconds: 120,
    },
    isRoutePending: false,
    isRouteError: false,
  },
} satisfies Meta<typeof CourseRouteMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowLivePosition: Story = {
  beforeEach: installMapAndLocationFakes,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const showButton = await canvas.findByRole("button", {
      name: "내 위치 표시",
    });
    const mapFrame = canvas.getByRole("region", { name: "코스 지도 테스트 화면" });

    await expect(renderedPath).toEqual(coursePath);
    await expect(watchPosition).not.toHaveBeenCalled();
    for (const width of [320, 390, 480]) {
      mapFrame.style.width = `${width}px`;
      const buttonBounds = showButton.getBoundingClientRect();
      const frameBounds = mapFrame.getBoundingClientRect();
      expect(buttonBounds.left).toBeGreaterThanOrEqual(frameBounds.left);
      expect(buttonBounds.right).toBeLessThanOrEqual(frameBounds.right);
    }
    showButton.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(watchPosition).toHaveBeenCalledOnce());

    emitPosition(firstFix);
    await waitFor(() => expect(currentMarker?.position).toEqual(firstFix));
    await expect(currentMarker?.icon.content).not.toContain("rotate(");

    emitPosition(nextFix);
    await waitFor(() => {
      expect(currentMarker?.position).toEqual(nextFix);
      expect(currentMarker?.icon.content).toContain("rotate(90deg)");
    });
    await expect(panTo).toHaveBeenCalledTimes(1);

    emitPosition(nextFix, 40);
    await waitFor(() =>
      expect(currentMarker?.icon.content).not.toContain("rotate("),
    );
    await userEvent.click(canvas.getByRole("button", { name: "내 위치 숨기기" }));
    await waitFor(() => {
      expect(clearWatch).toHaveBeenCalledWith(1);
      expect(currentMarker).toBeUndefined();
    });
    await expect(renderedPath).toEqual(coursePath);
  },
};
