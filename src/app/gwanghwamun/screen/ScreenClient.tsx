'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import PostitGame from './PostitGame';
import TableGame from './TableGame';
import { SET1, SET3, TABLE2, TABLE4 } from './questions';

/** 빔프로젝터용 전체화면 판. 라운드마다 한 장: ←/→ 로 넘기고, F 로 전체화면, 지하철 게임은 Space(정답) · N(다음 역) */
const SLIDES = [
  { kind: 'postit', set: SET1 },
  { kind: 'table', name: '이 사람 지목하기', how: '카드를 읽고 하나, 둘, 셋 하면 동시에 손가락으로 지목해요', cards: TABLE2 },
  { kind: 'postit', set: SET3 },
  { kind: 'table', name: '진실 2 거짓 1', how: '한 사람씩 주제로 이야기 3개를 말하고, 거짓 하나를 맞혀요', cards: TABLE4 },
  { kind: 'subway', title: '지하철역 호선 빨리 맞추기' }, // 라운드 5: 일단 그대로
  { kind: 'title', title: '광화문연가', sub: '오늘 하루, 옷깃이 스치는 시간' },
] as const;

// 모든 테이블 화면이 같은 상태를 보게: supabase 실시간 broadcast. 아무 화면에서 조작해도 전원에게 반영된다
type S = { i: number; open: number | null; done: Record<number, number[]>; c: Record<number, number> };
const INIT: S = { i: 0, open: null, done: {}, c: {} };
let rt: ReturnType<typeof createClient> | null = null;
const realtime = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  rt ??= createClient(url, key, { auth: { persistSession: false } });
  return rt;
};

// 틀리면 곤란해서 확실한 역만 둔다. 더 넣을 땐 [역, ...호선] 한 줄 추가
const STATIONS: [string, ...string[]][] = [
  ['시청', '1', '2'], ['종각', '1'], ['광화문', '5'], ['을지로입구', '2'], ['을지로3가', '2', '3'], ['을지로4가', '2', '5'],
  ['종로3가', '1', '3', '5'], ['교대', '2', '3'], ['강남', '2', '신분당'], ['고속터미널', '3', '7', '9'], ['건대입구', '2', '7'],
  ['홍대입구', '2', '경의중앙', '공항철도'], ['신도림', '1', '2'], ['사당', '2', '4'], ['잠실', '2', '8'], ['왕십리', '2', '5', '경의중앙', '수인분당'],
  ['동대문역사문화공원', '2', '4', '5'], ['충무로', '3', '4'], ['동작', '4', '9'], ['합정', '2', '6'], ['서울역', '1', '4', '경의중앙', '공항철도'],
  ['공덕', '5', '6', '경의중앙', '공항철도'], ['이태원', '6'], ['신촌', '2'], ['혜화', '4'], ['성수', '2'], ['선릉', '2', '수인분당'],
  ['종합운동장', '2', '9'], ['신논현', '9', '신분당'], ['양재', '3', '신분당'], ['영등포구청', '2', '5'], ['대림', '2', '7'], ['상수', '6'],
];
const COLOR: Record<string, string> = { '1': '#0052A4', '2': '#00A84D', '3': '#EF7C1C', '4': '#00A5DE', '5': '#996CAC', '6': '#CD7C2F', '7': '#747F00', '8': '#E6186C', '9': '#BDB092', 신분당: '#D4003B', 경의중앙: '#77C4A3', 공항철도: '#0090D2', 수인분당: '#F5A200' };
const pick = (prev: number) => { let n; do n = Math.floor(Math.random() * STATIONS.length); while (n === prev && STATIONS.length > 1); return n; };

export default function Screen({ host, start }: { host: boolean; start: number | null }) {
  const [s, setS] = useState<S>(INIT);
  const [st, setSt] = useState(0);
  const [show, setShow] = useState(false);
  const [cnt, setCnt] = useState<{ line: string; n: number } | null>(null); // 라운드 5 '호선 + 역 개수' 모드. M 으로 켜고 끈다
  const cur = useRef(s); cur.current = s;
  const ch = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    const sb = realtime();
    if (!sb) return;
    const c = sb.channel('gw-screen', { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'state' }, ({ payload }) => setS(payload as S))
      .on('broadcast', { event: 'hello' }, () => c.send({ type: 'broadcast', event: 'state', payload: cur.current })) // 새로 켠 화면에 지금 상태를 알려준다
      .subscribe((status) => { if (status === 'SUBSCRIBED') c.send({ type: 'broadcast', event: 'hello', payload: {} }); });
    ch.current = c;
    return () => { sb.removeChannel(c); ch.current = null; };
  }, []);

  // 라운드 이동·초기화·카드 넘기기는 진행자만, 포스트잇 열고 닫기(anyone)는 누구나
  const upd = useCallback((f: (p: S) => S, anyone = false) => { if (!host && !anyone) return; const n = f(cur.current); cur.current = n; setS(n); ch.current?.send({ type: 'broadcast', event: 'state', payload: n }); }, [host]);
  const openNote = useCallback((n: number) => upd((p) => ({ ...p, open: n, done: { ...p.done, [p.i]: [...new Set([...(p.done[p.i] ?? []), n])] } }), true), [upd]);
  const closeNote = useCallback(() => upd((p) => ({ ...p, open: null }), true), [upd]);
  const next = useCallback(() => upd((p) => ({ ...p, c: { ...p.c, [p.i]: Math.floor(Math.random() * 1000) + (p.c[p.i] ?? 0) + 1 } })), [upd]);
  const go = useCallback((d: number) => { setShow(false); upd((p) => ({ ...p, i: Math.max(0, Math.min(p.i + d, SLIDES.length - 1)), open: null })); }, [upd]);

  useEffect(() => { // 진행자 페이지의 '라운드 N 열기' 버튼: 연결이 붙은 뒤 그 라운드로 모든 화면을 옮긴다
    if (!host || !start) return;
    const t = setTimeout(() => upd((p) => ({ ...p, i: Math.min(Math.max(start - 1, 0), SLIDES.length - 1), open: null })), 1500);
    return () => clearTimeout(t);
  }, [host, start, upd]);

  useEffect(() => {
    if (!host) return; // 참가자는 키보드로 넘기지 못한다 (포스트잇은 PostitGame 이 따로 받는다)
    const k = (e: KeyboardEvent) => {
      const kind = SLIDES[cur.current.i].kind;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'f' || e.key === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
      else if ((e.key === 'r' || e.key === 'R') && e.shiftKey) { setShow(false); upd(() => INIT); } // Shift+R: 모든 화면을 처음 상태로
      else if (e.key === ' ') { e.preventDefault(); if (kind === 'table') next(); else setShow((x) => !x); }
      else if ((e.key === 'n' || e.key === 'N') && kind === 'subway') { setSt((p) => pick(p)); setShow(false); setCnt((c) => (c ? { line: String(1 + Math.floor(Math.random() * 9)), n: 3 + Math.floor(Math.random() * 3) } : c)); }
      else if ((e.key === 'm' || e.key === 'M') && kind === 'subway') { setShow(false); setCnt((c) => (c ? null : { line: String(1 + Math.floor(Math.random() * 9)), n: 3 + Math.floor(Math.random() * 3) })); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [host, go, next]);

  const i = s.i, sl = SLIDES[i], [name, ...lines] = STATIONS[st];
  const hint = sl.kind === 'postit' ? ' · 번호+Enter 열기 · Esc 닫기' : sl.kind === 'table' ? ' · Space 다음 카드' : sl.kind === 'subway' ? ' · Space 정답/예시 · N 다음 · M 호선+개수 모드' : '';

  return (
    <main style={{ position: 'fixed', inset: 0, overflow: 'auto', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '3vw', background: 'radial-gradient(120% 90% at 50% 100%,#243055,#0B1020 70%)', color: '#F7F0E6', fontFamily: "'Noto Sans KR',system-ui,sans-serif", wordBreak: 'keep-all' }}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap');body{margin:0;background:#0B1020}"}</style>
      {sl.kind === 'postit' && <PostitGame key={i} round={i + 1} items={sl.set as unknown as string[][]} open={s.open} done={s.done[i] ?? []} onOpen={openNote} onClose={closeNote} />}
      {sl.kind === 'table' && <TableGame round={i + 1} name={sl.name} how={sl.how} cards={sl.cards as unknown as string[]} idx={s.c[i] ?? 0} onNext={next} />}
      {sl.kind === 'subway' && <div>
        <p style={{ margin: 0, fontSize: 'min(2.2vw,28px)', letterSpacing: '.3em', color: '#F4B968', fontWeight: 700 }}>ROUND {i + 1}</p>
        <h1 style={{ margin: '2vw 0 0', fontSize: 'min(7vw,96px)', lineHeight: 1.2, fontWeight: 900 }}>{sl.title}</h1>
        {cnt ? <div style={{ marginTop: '3vw' }}>
          <p style={{ margin: 0, fontSize: 'min(11vw,170px)', fontWeight: 900 }}><span style={{ background: COLOR[cnt.line], borderRadius: 999, padding: '0 .35em' }}>{cnt.line}호선</span></p>
          <p style={{ margin: '1.5vw 0 0', fontSize: 'min(8vw,120px)', fontWeight: 900, color: '#F4B968' }}>역 {cnt.n}개 말하기</p>
          <p style={{ margin: '2vw 0 0', minHeight: '4vw', fontSize: 'min(3vw,44px)', color: '#A7AFC4' }}>{show && `예시: ${STATIONS.filter(([, ...l]) => l.includes(cnt.line)).map(([n]) => n).join(' · ') || '준비된 예시가 없어요'}`}</p>
        </div> : <div style={{ marginTop: '3vw' }}>
          <p style={{ margin: 0, fontSize: 'min(12vw,180px)', fontWeight: 900, color: '#F4B968' }}>{name}</p>
          <div style={{ marginTop: '2vw', minHeight: 'min(9vw,120px)', display: 'flex', gap: '1.5vw', justifyContent: 'center', flexWrap: 'wrap' }}>
            {show && lines.map((l) => <span key={l} style={{ background: COLOR[l], color: '#fff', borderRadius: 999, padding: '.4vw 2.4vw', fontSize: 'min(5vw,72px)', fontWeight: 900 }}>{/^\d$/.test(l) ? `${l}호선` : l}</span>)}
          </div>
        </div>}
      </div>}
      {sl.kind === 'title' && <div>
        <p style={{ margin: 0, fontSize: 'min(2.2vw,28px)', letterSpacing: '.3em', color: '#F4B968', fontWeight: 700 }}>광화문연가</p>
        <h1 style={{ margin: '2vw 0 0', fontSize: 'min(11vw,160px)', lineHeight: 1.2, fontWeight: 900 }}>{sl.title}</h1>
        <p style={{ margin: '2vw 0 0', fontSize: 'min(3.2vw,44px)', color: '#A7AFC4' }}>{sl.sub}</p>
      </div>}
      {host && <p style={{ position: 'fixed', bottom: 12, right: 16, margin: 0, fontSize: 12, color: '#6B7390' }}>← → 넘기기 · F 전체화면{hint} · Shift+R 전체 초기화 · 모든 테이블 화면이 같이 움직여요</p>}
    </main>
  );
}
