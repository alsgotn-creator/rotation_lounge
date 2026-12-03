/** 광화문연가 랜딩 설정. 날짜·가격·안내 표는 여기 한곳에서만 고친다 (날짜는 모두 한국 시간) */
export const APPLY_END = '2026-12-16T09:00:00+09:00'; // 이때부터 신청 마감
export const PRICE = 42000;

/** 모임 안내 표. 참가비 칸의 값은 가격 로직이 대신 그린다. '['로 시작하는 값은 '아직 미정' 모양으로 보인다 */
export const INFO: [string, string][] = [
  ['일시', '2026년 12월 17일(목) 오후 7시 ~ 10시'],
  ['장소', '광화문 인근 공간 (참가자에게 따로 안내)'],
  ['대상', '92~02년생 광화문 근처 직장인'],
  ['인원', '8 : 8 ~ 10 : 10'],
  ['참가비', ''],
  ['신청 마감', '12월 16일(수) 오전 9시'],
];

/** 신청을 받는 중인지 (마감 시각은 한국 시간으로 적어 두어서 기기 시간대와 무관하다) */
export const isClosed = (now: number) => now >= Date.parse(APPLY_END);

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 인스타 DM 등 앱 밖에서 받은 신청 (성별별 인원). 앱 신청과 합쳐 남은 자리를 센다. 앱 밖 신청이 늘면 여기만 고친다 */
export const OFFLINE_TAKEN = { f: 4, m: 2 };
export const seatsLeft = (s: { seatsF: number; seatsM: number }) => ({ f: Math.max(0, s.seatsF - OFFLINE_TAKEN.f), m: Math.max(0, s.seatsM - OFFLINE_TAKEN.m) });
