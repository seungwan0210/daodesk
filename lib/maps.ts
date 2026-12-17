import type { Venue } from "@/types";

/** 관리자에 입력한 주소로 지도와 길찾기를 엽니다. 주소가 없으면 링크를 만들지 않습니다. */
export function venueMapLinks(venue: Pick<Venue, "name" | "address">) {
  const address = venue.address.trim();
  if (!address) return null;
  const query = encodeURIComponent([venue.name.trim(), address].filter(Boolean).join(" "));
  return {
    map: `https://map.naver.com/p/search/${query}`,
    directions: `https://map.kakao.com/link/search/${query}`,
  };
}

/** 사진 목록이 있으면 그 순서를 쓰고, 예전 데이터는 대표 사진 한 장으로 봅니다. */
export function venuePhotos(venue: Pick<Venue, "image" | "images">) {
  const images = (venue.images ?? []).map((item) => item.trim()).filter(Boolean);
  if (images.length > 0) return images;
  return venue.image?.trim() ? [venue.image.trim()] : [];
}

/** 숫자만 남겨 전화 앱으로 연결합니다. 번호가 없으면 링크를 만들지 않습니다. */
export function venuePhoneHref(phone: string) {
  const compact = phone.trim().replace(/[^\d+]/g, "");
  return compact ? `tel:${compact}` : "";
}

/** 라벨과 내용이 모두 있는 추가 정보만 남깁니다. */
export function visibleVenueFacts(venue: Pick<Venue, "facts">) {
  return (venue.facts ?? []).filter((item) => item.label.trim() && item.value.trim());
}

export function cityOf(region: string) {
  return region.split(" ")[0] ?? region;
}
