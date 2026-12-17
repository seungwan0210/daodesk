# 다트 포털

대회 엔트리, 업장 소개, 소식, 관리자 화면으로 이루어진 첫 버전입니다.

## 실행

1. [Node.js LTS](https://nodejs.org/)가 설치되어 있어야 합니다.
2. 이 폴더에서 의존성을 설치합니다.

```bash
npm install
```

3. 개발 서버를 켭니다.

```bash
npm run dev
```

4. 브라우저에서 http://localhost:3000 을 엽니다.

## 고치는 위치

- 대회와 추가 입력 항목: `data/tournaments.ts`
- 업장: `data/venues.ts`
- 소식: `data/news.ts`
- 메뉴: `data/navigation.ts`
- 접수 저장: `lib/entries.ts` (브라우저 localStorage)
- 대회 안내 문구 저장: `lib/notices.ts`
- 직접 등록한 소식: `lib/news-store.ts`
