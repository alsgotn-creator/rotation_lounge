import { IDEAL_MAX } from './double';

/** 캐릭터(펜 선 일러스트). shape 칸에 캐릭터 id를 저장한다. 포인트 소품 색이 연애 컬러. */
export const CHARS = { f: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'], m: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'] } as const;
export const SHAPES = [...CHARS.f, ...CHARS.m] as const;
export type Shape = (typeof SHAPES)[number];

/** 꾸미기(여러 개 고를 수 있음). prop 칸에 'glasses,blush'처럼 저장한다. 안경류는 하나만. */
export const ACCS = ['glasses', 'sunglasses', 'blush', 'freckles', 'sparkle', 'hearts'] as const;
export type Acc = (typeof ACCS)[number];
export const ACC_KO: Record<Acc, string> = { glasses: '안경', sunglasses: '선글라스', blush: '볼터치', freckles: '주근깨', sparkle: '반짝반짝', hearts: '하트' };
export const EYEWEAR: readonly Acc[] = ['glasses', 'sunglasses'];
export const GLASSED: readonly Shape[] = ['f5', 'm2']; // 그림에 이미 안경이 있는 캐릭터
/** 저장된 prop 값을 꾸미기 목록으로. 모르는 값(옛 소품 'ribbon' 등)은 버린다 */
export const parseAccs = (v: string | null | undefined) => (v ?? '').split(',').filter((a): a is Acc => (ACCS as readonly string[]).includes(a));

export type RegistrationInput = {
  area: string; mbti: string; keywords: string[]; answers: number[];
  shape: string; prop?: string; consent: boolean;
  ideal?: string; charm?: string; // 더블 라운지만
};

/** 사전 등록 입력 검사. 문제가 없으면 null, 있으면 사용자에게 보여줄 문장 */
export function registrationError(r: RegistrationInput, double = false): string | null {
  // 바깥(API)에서 들어온 JSON은 모양을 믿을 수 없다: 문자열 아닌 값에 .trim()을 부르면 500이 난다
  if (!r || typeof r.area !== 'string' || typeof r.mbti !== 'string' || !Array.isArray(r.keywords) || r.keywords.some((k) => typeof k !== 'string') || (r.prop != null && typeof r.prop !== 'string')) return '입력을 다시 확인해주세요.';
  if (!double) { // 더블 라운지(광화문)는 사는 곳·MBTI·키워드를 받지 않는다 (이상형·매력 포인트만)
    if (!r.area.trim() || r.area.trim().length > 20) return '사는 곳을 적어주세요.';
    if (!/^[EI][NS][FT][JP]$/.test(r.mbti.toUpperCase())) return 'MBTI를 골라주세요.';
    const kw = r.keywords.map((k) => k.trim()).filter(Boolean);
    if (kw.length < 1 || kw.length > 2 || kw.some((k) => k.length > 15)) return '키워드는 1~2개, 15자 이내로 적어주세요.';
  }
  if (!Array.isArray(r.answers) || r.answers.length !== 15 || r.answers.some((a) => !Number.isInteger(a) || a < 1 || a > 5)) return '질문 15개에 모두 답해주세요.';
  if (!SHAPES.includes(r.shape as Shape)) return '캐릭터를 골라주세요.';
  const acc = (r.prop ?? '').split(',').filter(Boolean);
  if (acc.length !== parseAccs(r.prop).length || new Set(acc).size !== acc.length || acc.filter((a) => EYEWEAR.includes(a as Acc)).length > 1) return '꾸미기를 다시 골라주세요.';
  if (double) for (const [v, label] of [[r.ideal, '이상형'], [r.charm, '매력 포인트']] as const)
    if (typeof v !== 'string' || !v.trim() || v.trim().length > IDEAL_MAX) return `${label}을 ${IDEAL_MAX}자 이내로 적어주세요.`;
  if (r.consent !== true) return '개인정보 수집에 동의해주세요.';
  return null;
}
