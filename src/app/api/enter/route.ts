import { NextResponse } from 'next/server';
import { db, hasDb } from '../../../lib/server/supabase';
import { signApp } from '../../../lib/server/auth';
import { inviteCookie, isLocked } from '../../../lib/server/invite';
import { formatPhone, isPhone } from '../../../lib/signup/validate';
import { DEMO_PHONE } from '../../../lib/domain/demo';
import { isGwanghwamun } from '../../../lib/signup/rules';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

// 랜딩의 '라운지 입장하기': 승인(확정)된 신청의 휴대폰 번호를 넣으면 그 행사 라운지로 들어간다.
// shortcut: 번호만 알면 들어올 수 있다. 그래서 모임이 끝나면 호스트가 '닫기'로 막는다.
export async function POST(req: Request) {
  if (!hasDb()) return fail('지금은 입장할 수 없어요.', 503);
  const { phone, scope } = await req.json().catch(() => ({ phone: '', scope: '' }));
  const gw = scope === 'gw'; // /enter 링크: 광화문 모임 전용
  const p = formatPhone(String(phone ?? '').slice(0, 20));
  if (!isPhone(p)) return fail('휴대폰 번호를 확인해주세요.');
  const { data } = await db().from('applications').select('id,events(id,slug,starts_at,venue)').eq('phone', p).eq('status', 'confirmed');
  const rows = (data ?? []).map((r) => ({ id: r.id as string, ev: r.events as unknown as { id: string; slug: string; starts_at: string; venue: string } })).filter((r) => r.ev && (gw === isGwanghwamun(r.ev))); // 광화문 모임은 /enter, 그 밖의 모임은 첫 화면: 서로 섞이지 않는다
  // 시연 번호: 이 번호로 확정된 실제 자리(테스트용)가 있으면 그 자리로, 없으면 시연 모임(demo-)으로
  if (!rows.length && p === DEMO_PHONE) return gw ? fail('더미 게스트(010 0000 0000)로 광화문 모임에 신청하고 승인해 두세요.', 404) : enterDemo();
  if (!rows.length) return fail('승인된 신청을 찾지 못했어요. 신청할 때 쓴 번호인지 확인해주세요.', 404);
  // 여러 번 참가했다면 아직 안 끝난(시작 12시간 전 이후) 가장 가까운 행사, 없으면 가장 최근 행사
  // 호스트가 '닫기'로 잠근 지난 모임은 건너뛰고 열려 있는 모임으로 들어간다 (모두 잠겼으면 아래에서 '끝난 모임')
  const live = (await Promise.all(rows.map(async (r) => ((await isLocked(r.ev.id)) ? null : r)))).filter((r): r is (typeof rows)[number] => !!r);
  if (live.length) rows.splice(0, rows.length, ...live);
  const since = Date.now() - 12 * 3600e3, t = (r: (typeof rows)[number]) => new Date(r.ev.starts_at).getTime();
  const pick = rows.filter((r) => t(r) >= since).sort((a, b) => t(a) - t(b))[0] ?? rows.sort((a, b) => t(b) - t(a))[0];
  if (await isLocked(pick.ev.id)) return fail('끝난 모임이에요. 다음 모임에서 만나요!', 403);
  // 광화문 더미 게스트: 들어올 때마다 등록 정보를 지워서 질문지(사전 등록)부터 다시 한다. 신청서의 이름·성별·나이는 그대로 쓴다
  if (gw && p === DEMO_PHONE) { const { error } = await db().from('participants').delete().eq('application_id', pick.id); if (error) return fail('다시 시도해주세요.', 500); }
  return entered(pick.ev, pick.id);
}

function entered(ev: { id: string; slug: string }, appId: string) {
  const res = NextResponse.json({ ok: true, slug: ev.slug });
  res.cookies.set({ name: inviteCookie(ev.id), value: signApp(appId), httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 120 });
  return res;
}

// 시연용 게스트: demo- 모임의 확정 자리 하나에 앉히고, 그 자리의 등록 정보를 지워서 사전 등록(가치관 문제 포함)부터 직접 하게 한다
async function enterDemo() {
  const { data: ev } = await db().from('events').select('id,slug').like('slug', 'demo-%').order('starts_at').limit(1).maybeSingle();
  if (!ev || (await isLocked(ev.id))) return fail('지금은 시연 모임이 없어요.', 404);
  const { data: apps } = await db().from('applications').select('id').eq('event_id', ev.id).eq('status', 'confirmed');
  if (!apps?.length) return fail('지금은 시연 모임이 없어요.', 404);
  const a = apps[Math.floor(Math.random() * apps.length)];
  // 그 자리에 대한 쪽지·선택도 같이 지워진다(on delete cascade). 시연 모임이라 괜찮다
  const { error } = await db().from('participants').delete().eq('application_id', a.id);
  if (error) return fail('다시 시도해주세요.', 500);
  return entered(ev, a.id);
}
