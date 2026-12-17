import type { Venue } from "@/types";

/** 다트라이브 설치 업장 샘플. 카드 내용만 이 파일에서 바꿉니다. */
export const venues: Venue[] = [
  {
    id: "gangnam-bullseye",
    name: "강남 불스아이",
    region: "서울 강남구",
    address: "서울 강남구 테헤란로 123",
    machineCount: 4,
    guide: "2호선 강남역 3번 출구에서 도보 5분. 코너 건물 3층, 엘리베이터 이용.",
  },
  {
    id: "hongdae-triple",
    name: "홍대 트리플",
    region: "서울 마포구",
    address: "서울 마포구 와우산로 45",
    machineCount: 6,
    guide: "2호선 홍대입구역 9번 출구에서 도보 7분. 골목 안쪽 검정 간판.",
  },
  {
    id: "seomyeon-lounge",
    name: "서면 다트라운지",
    region: "부산 부산진구",
    address: "부산 부산진구 서면로 68",
    machineCount: 3,
    guide: "1·2호선 서면역 8번 출구에서 도보 4분. 1층 입구에서 바로 입장.",
  },
  {
    id: "dunsan-180",
    name: "둔산 180",
    region: "대전 서구",
    address: "대전 서구 둔산로 22",
    machineCount: 2,
    guide: "대전시청역에서 도보 10분. 상가 2층, 스타벅스 옆 계단.",
  },
];
