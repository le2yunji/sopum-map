import { Types } from "mongoose";

import { createApiError, type CourseDetailData } from "@sopum-map/shared";

import CourseLikeModel from "../../models/course-like.model.js";
import CourseShopVisitModel from "../../models/course-shop-visit.model.js";
import CourseModel from "../../models/course.model.js";
import ShopModel from "../../models/shop.model.js";
import UserModel from "../../models/user.model.js";
import { getMainShopImageUrl } from "../../utils/shop-image.js";

import {
  assertCourseVisibleToViewer,
  createCourseViewerData,
} from "./course-detail.mapper.js";
import {
  getCourseShopCoordinates,
  isCourseShopUnavailable,
} from "./course.helper.js";

/** 코스의 공개 범위와 조회자별 상태를 포함한 상세 정보를 반환합니다. */
export async function getCourseDetail(
  userId: string | undefined,
  courseId: string,
): Promise<CourseDetailData> {
  const objectUserId = userId ? new Types.ObjectId(userId) : undefined;

  const objectCourseId = new Types.ObjectId(courseId);

  const course = await CourseModel.findById(objectCourseId).lean();

  if (!course) {
    throw createApiError({
      status: 404,
      code: "COURSE_NOT_FOUND",
      message: "코스를 찾을 수 없습니다.",
    });
  }

  assertCourseVisibleToViewer(
    {
      courseType: course.courseType,
      userId: course.userId ?? null,
      isPublic: course.isPublic,
    },
    userId,
  );

  /**
   * 비로그인 사용자는 좋아요 문서를 조회하지 않습니다.
   *
   * 존재하지 않는 가짜 사용자 ObjectId로 쿼리하는 것을 막습니다.
   */
  const currentUserLikePromise = objectUserId
    ? CourseLikeModel.exists({
        courseId: objectCourseId,
        userId: objectUserId,
      })
    : Promise.resolve(null);

  const [author, currentUserLike] = await Promise.all([
    course.userId
      ? UserModel.findById(course.userId)
          .select({
            _id: 1,
            nickname: 1,
            profileImage: 1,
          })
          .lean()
      : Promise.resolve(null),

    currentUserLikePromise,
  ]);

  const viewerData = createCourseViewerData({
    course: {
      courseType: course.courseType,
      userId: course.userId ?? null,
      isPublic: course.isPublic,
    },
    viewerId: userId,
    author,
    likeCount: course.likeCount ?? 0,
    isLiked: currentUserLike !== null,
  });

  /**
   * 코스에 저장된 방문 순서를 기준으로 상점을 정렬합니다.
   */
  const orderedCourseShops = [...course.shops].sort(
    (first, second) => first.order - second.order,
  );

  const shopIds = orderedCourseShops.map((courseShop) => courseShop.shopId);

  /**
   * 비로그인 사용자는 방문 완료 문서를 조회하지 않습니다.
   *
   * 비로그인 상태에서는 모든 상점을 미방문 상태로 표시합니다.
   */
  const courseShopVisitsPromise = objectUserId
    ? CourseShopVisitModel.find({
        userId: objectUserId,
        courseId: objectCourseId,
        shopId: {
          $in: shopIds,
        },
      })
        .select({
          shopId: 1,
        })
        .lean()
    : Promise.resolve([]);

  /**
   * 상점의 현재 정보와 로그인 사용자의 방문 상태를 함께 조회합니다.
   *
   * 폐점하거나 숨겨진 상점도 코스 방문 순서에서는 유지해야 하므로
   * 상점 조회에 status 조건을 넣지 않습니다.
   */
  const [shops, courseShopVisits] = await Promise.all([
    ShopModel.find({
      _id: {
        $in: shopIds,
      },
    })
      .select({
        _id: 1,
        name: 1,
        address: 1,
        images: 1,
        regionGroup: 1,
        location: 1,
        status: 1,
      })
      .lean(),

    courseShopVisitsPromise,
  ]);

  const shopMap = new Map(shops.map((shop) => [shop._id.toString(), shop]));

  const visitedShopIds = new Set(
    courseShopVisits.map((visit) => visit.shopId.toString()),
  );

  /**
   * 코스에 포함된 상점 문서가 삭제된 경우에는
   * 이름과 주소 등을 안전하게 복구할 수 없으므로 오류를 반환합니다.
   *
   * 폐점 상점은 삭제하지 않고 status=closed로 관리합니다.
   */
  if (shops.length !== orderedCourseShops.length) {
    throw createApiError({
      status: 500,
      code: "COURSE_SHOP_DATA_MISSING",
      message: "코스에 포함된 일부 상점 정보를 찾을 수 없습니다.",
    });
  }

  const detailShops = orderedCourseShops.map((courseShop) => {
    const shop = shopMap.get(courseShop.shopId.toString());

    if (!shop) {
      throw createApiError({
        status: 500,
        code: "COURSE_SHOP_DATA_MISSING",
        message: "코스에 포함된 일부 상점 정보를 찾을 수 없습니다.",
      });
    }

    const { latitude, longitude } = getCourseShopCoordinates(shop);

    return {
      id: shop._id.toString(),

      name: shop.name,
      address: shop.address,

      mainImageUrl: getMainShopImageUrl(shop.images ?? []),

      regionGroup: shop.regionGroup,

      latitude,
      longitude,

      status: shop.status,

      isUnavailable: isCourseShopUnavailable(shop.status),

      isVisited: visitedShopIds.has(shop._id.toString()),

      order: courseShop.order,

      memo: courseShop.memo ?? null,

      walkingDistanceFromPreviousMeters:
        courseShop.walkingDistanceFromPreviousMeters ?? null,

      walkingDurationFromPreviousSeconds:
        courseShop.walkingDurationFromPreviousSeconds ?? null,
    };
  });

  return {
    id: course._id.toString(),

    courseType: course.courseType,

    sourceFolderId: course.sourceFolderId?.toString() ?? null,

    title: course.title,

    description: course.description ?? null,

    regionGroup: course.regionGroup,

    isPublic: course.courseType === "recommended" ? true : course.isPublic,

    isOfficialPick:
      course.courseType === "user_created" &&
      course.isPublic &&
      (course.isOfficialPick ?? false),

    ...viewerData,

    shops: detailShops,

    createdAt: course.createdAt.toISOString(),

    updatedAt: course.updatedAt.toISOString(),
  };
}
