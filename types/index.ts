/** 화면과 저장소가 함께 쓰는 데이터 모양입니다. */

export type FeeDivision = {
  id: string;
  label: string;
  /** 국내 참가비. 원. */
  krw: number;
  /** 해외 참가비. 비우면 그 부문은 PayPal 결제를 받지 않습니다. */
  usd?: number;
  /** 이 부문의 입금 완료 정원. 없으면 부문 제한이 없습니다. */
  capacityLimit?: number | null;
};

export type TournamentPayment = {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  bankNote: string;
  paypalUrl: string;
  paypalEmail: string;
  paypalNote: string;
};

export type EntryPayment = {
  method: "bank" | "paypal";
  currency: "KRW" | "USD";
  amount: number;
  payerName: string;
  divisions: { id: string; label: string; amount: number }[];
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  bankNote: string;
  paypalUrl: string;
  paypalEmail: string;
  paypalNote: string;
};

/** 대회 문구의 선택 번역. 한국어 본문은 대회 필드에 두고, 비어 있으면 그 본문을 그대로 씁니다. */
export type ContentLocale = "en" | "ja";

export type TranslatedField = {
  label?: string;
  placeholder?: string;
  /** 한국어 선택지와 같은 순서. 비어 있는 칸은 한국어 선택지를 보여 줍니다. */
  options?: string[];
};

export type TournamentTranslation = {
  title?: string;
  summary?: string;
  notice?: string;
  place?: string;
  dateLabel?: string;
  fee?: string;
  /** 참가 부문 id → 번역된 부문명. */
  divisions?: Record<string, string>;
  bankNote?: string;
  paypalNote?: string;
  /** 추가 질문 id → 번역. */
  fields?: Record<string, TranslatedField>;
};

export type ExtraField = {
  id: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  /** 있으면 텍스트 대신 선택 목록으로 그립니다. */
  options?: string[];
  /** 길이가 긴 메모 칸입니다. */
  multiline?: boolean;
};

export type TournamentStatus = "예정" | "모집중" | "마감임박" | "마감" | "종료";

export type TournamentAccent = "red" | "blue" | "amber";

export type TournamentTag = "싱글" | "복식" | "여성부";

export type Tournament = {
  id: string;
  title: string;
  tag: TournamentTag;
  formatLabel: string;
  dateLabel: string;
  place: string;
  fee: string;
  capacity: string;
  /** 입금 완료 기준 최대 인원. null이면 제한이 없습니다. */
  capacityLimit?: number | null;
  /** 관리자가 접수 기간과 상관없이 신청을 닫은 상태입니다. */
  closedEarly?: boolean;
  status: TournamentStatus;
  /** 이 시각이 되기 전에는 예정이고 신청할 수 없습니다. */
  entryOpensAt?: string;
  /** 이 시각이 지나면 엔트리는 마감입니다. 대회일이 지나기 전까지 종료가 되지 않습니다. */
  deadlineAt?: string;
  /** 대회일. 이 날짜가 끝나면 종료가 되어 지난대회로 갑니다. YYYY-MM-DD. */
  eventAt?: string;
  summary: string;
  /** 신청 창에 보이는 기본 안내. 관리자에서 덮어쓸 수 있습니다. */
  notice: string;
  accent: TournamentAccent;
  extraFields: ExtraField[];
  /** 금액이 있는 참가 부문. 여러 개를 고르면 신청 화면에서 합산합니다. */
  divisions?: FeeDivision[];
  /** 계좌이체와 PayPal 안내. */
  payment?: TournamentPayment;
  /** 목록에 쓰는 대표 사진. 주소 또는 asset: 참조. */
  coverImage?: string;
  /** 상세 상단과 본문 뒤 배경. 비어 있으면 대표 사진을 사용합니다. */
  backgroundImage?: string;
  /** 예전 단일 상세 이미지. 갤러리가 없을 때 사용합니다. */
  detailImage?: string;
  /** 상세 페이지에 세로로 이어 붙이는 사진. */
  gallery?: string[];
  /** 엔트리 확인 화면에 보여줄 항목 id. name, card, phone, paid 또는 질문 id. */
  publicFields?: string[];
  /** 영어·일본어 문구. 일정, 가격, 계좌, 사진은 한국어 본문만 사용합니다. */
  i18n?: Partial<Record<ContentLocale, TournamentTranslation>>;
};

export type EntryExtra = {
  fieldId: string;
  label: string;
  value: string;
};

export type Entry = {
  id: string;
  tournamentId: string;
  tournamentTitle: string;
  name: string;
  /** 신청자 영문 이름. 모든 대회 공통. */
  englishName?: string;
  phone: string;
  /** 신청자 이메일. 모든 대회 공통. */
  email?: string;
  /** 본인 확인용 16자리 카드번호. */
  cardNumber?: string;
  /** 신청 때 받은 4자리 비밀번호의 해시. 원문은 저장하지 않습니다. */
  passwordHash?: string;
  /** 신청 화면에서 고른 언어. 정산 열은 바꾸지 않고 표기만 합니다. */
  entryLang?: "ko" | "en" | "ja";
  extras: EntryExtra[];
  /** 신청 당시의 금액, 수단, 계좌 또는 PayPal 안내. */
  payment?: EntryPayment;
  paid: boolean;
  createdAt: string;
};

export type NewEntry = Omit<Entry, "id" | "paid" | "createdAt">;

export type VenueFact = {
  id: string;
  label: string;
  value: string;
};

export type Venue = {
  id: string;
  name: string;
  region: string;
  address: string;
  machineCount: number;
  guide: string;
  /** 대표 사진. 사진 목록의 첫 장과 같게 맞춥니다. */
  image?: string;
  /** 업장 사진. 첫 장이 대표 사진입니다. */
  images?: string[];
  /** 영업시간. 비어 있으면 화면에 나오지 않습니다. */
  hours?: string;
  /** 연락처. 비어 있으면 화면에 나오지 않습니다. */
  phone?: string;
  /** 지점마다 다른 안내. 라벨과 내용이 모두 있을 때만 보입니다. */
  facts?: VenueFact[];
};

export type NewsCategory = "공지" | "소식";

export type NewsFact = {
  id: string;
  label: string;
  value: string;
};

export type NewsLink = {
  label: string;
  href: string;
};

export type NewsPost = {
  id: string;
  category: NewsCategory;
  title: string;
  date: string;
  summary: string;
  tags?: string[];
  body: string[];
  /** 목록 썸네일. 배경 이미지가 없으면 상세 배경으로도 사용합니다. */
  image?: string;
  /** 상세 상단과 본문 뒤 배경. 비어 있으면 썸네일을 사용합니다. */
  backgroundImage?: string;
  /** 상세 본문에 세로로 이어 보여주는 포스터 */
  detailImages?: string[];
  facts?: NewsFact[];
  link?: NewsLink;
};
