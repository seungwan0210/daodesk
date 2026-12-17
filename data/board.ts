import type { BoardCategory } from "@/lib/community";

export type BoardPost = {
  id: string;
  title: string;
  author: string;
  date: string;
  excerpt: string;
  body: string;
  category: BoardCategory;
};

/** 자유게시판 샘플. 번역은 data/i18n 언어 파일에서 고칩니다. */
export const boardPosts: BoardPost[] = [
  {
    id: "practice-partner",
    title: "주말에 연습 상대 구합니다",
    author: "김다트",
    date: "2026. 3. 9",
    excerpt: "강남에서 501 연습하실 분 계시면 댓글 대신 여기 글로 남겨 주세요.",
    body: "토요일 오후에 강남 불스아이 근처에서 501 싱글을 가볍게 치고 싶습니다. 레이팅은 8대이고, 두 게임 정도면 충분합니다.",
    category: "잡담",
  },
  {
    id: "gangnam-tip",
    title: "강남 매장 자리 추천",
    author: "박불스",
    date: "2026. 3. 7",
    excerpt: "창가 쪽 1번 기기가 조명이 고르고 줄이 짧았습니다.",
    body: "저녁 7시쯤 가 보니 창가 1번이 비어 있었습니다. 엘리베이터로 3층까지 올라가면 바로 카운터입니다.",
    category: "장비/세팅",
  },
  {
    id: "rating-question",
    title: "싱글 레이팅은 어디서 보나요",
    author: "이크리켓",
    date: "2026. 3. 5",
    excerpt: "엔트리 신청란의 레이팅을 카드 기준으로 적어도 되는지 궁금합니다.",
    body: "다트라이브 카드에 보이는 싱글 레이팅을 신청 당일 숫자로 적으면 됩니다. 대회 안내에도 같은 기준이 적혀 있습니다.",
    category: "질문",
  },
  {
    id: "weekend-meetup",
    title: "서면 주말 모임 후기",
    author: "최라인",
    date: "2026. 3. 3",
    excerpt: "1번 기기 점검 시간만 피하면 세 대를 편하게 쓸 수 있었습니다.",
    body: "일요일 낮에 서면 다트라운지에 다녀왔습니다. 안내된 점검 시간 이후라 세 대 모두 열려 있었고, 역에서 가깝습니다.",
    category: "대회후기",
  },
];
