import type { Tournament } from "@/types";

/** 대회 카드, 태그, 신청 추가 항목. 이 목록만 고치면 카드와 폼이 같이 바뀝니다. */
export const tournaments: Tournament[] = [
  {
    id: "spring-open",
    title: "2026 봄 싱글 오픈",
    tag: "싱글",
    formatLabel: "501 싱글",
    dateLabel: "2026. 3. 15 (일) 13:00",
    place: "강남 불스아이",
    fee: "20,000원",
    capacity: "32명",
    status: "모집중",
    summary: "개인전입니다. 예선 조는 다트라이브 싱글 레이팅으로 나눕니다.",
    notice:
      "디비전과 싱글 레이팅을 적어 주세요. 레이팅은 신청 당일 다트라이브 카드 기준입니다.",
    accent: "red",
    extraFields: [
      {
        id: "division",
        label: "디비전",
        required: true,
        options: ["초심", "중급", "상급"],
      },
      {
        id: "rating",
        label: "싱글 레이팅",
        placeholder: "예: 8.5",
        required: true,
      },
    ],
  },
  {
    id: "cricket-league",
    title: "크릭켓 복식 4강",
    tag: "복식",
    formatLabel: "2인 1조",
    dateLabel: "2026. 3. 22 (일) 14:00",
    place: "홍대 트리플",
    fee: "팀당 40,000원",
    capacity: "8팀",
    status: "마감임박",
    summary: "복식 크릭켓입니다. 팀 이름과 파트너를 함께 적어 한 번만 신청해 주세요.",
    notice: "팀당 한 번만 신청합니다. 파트너가 바뀌면 접수 후 운영자에게 알려 주세요.",
    accent: "blue",
    extraFields: [
      {
        id: "teamName",
        label: "팀명",
        placeholder: "예: 홍대 불스",
        required: true,
      },
      {
        id: "partner",
        label: "파트너명",
        placeholder: "함께 출전하는 분",
        required: true,
      },
    ],
  },
  {
    id: "monthly-women",
    title: "먼슬리 여성부",
    tag: "여성부",
    formatLabel: "여성 먼슬리",
    dateLabel: "2026. 4. 5 (일) 12:00",
    place: "부산 서면 다트라운지",
    fee: "15,000원",
    capacity: "16명",
    status: "예정",
    summary: "여성 플레이어 대상 먼슬리입니다. 소속 업장과 메모를 받을 수 있습니다.",
    notice: "여성 플레이어만 신청할 수 있습니다. 소속은 주로 이용하는 업장명을 적어 주세요.",
    accent: "amber",
    extraFields: [
      {
        id: "club",
        label: "소속",
        placeholder: "예: 서면 다트라운지",
        required: true,
      },
      {
        id: "note",
        label: "비고",
        placeholder: "요청 사항이 있으면 적어 주세요",
        multiline: true,
      },
    ],
  },
];

export function getTournament(id: string) {
  return tournaments.find((item) => item.id === id);
}
