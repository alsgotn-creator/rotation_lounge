'use client';
import { useEffect, useState } from 'react';

/** 빔프로젝터용 전체화면 판. 라운드마다 한 장: ←/→ 로 넘기고, F 로 전체화면, 지하철 게임은 Space(정답) · N(다음 역) */
const SLIDES = [
  { title: '익명 게임', sub: '이름 없이 · 번호로만' },
  { title: '팀별 게임', sub: '파트너와 한 팀' },
  { title: '단체 게임', sub: '모두 함께' },
  { title: '지하철역 호선 빨리 맞추기', sub: '', subway: true },
  { title: '광화문연가', sub: '오늘 하루, 옷깃이 스치는 시간' },
];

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

export default function Screen() {
  const [i, setI] = useState(0);
  const [st, setSt] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { setI((x) => Math.min(x + 1, SLIDES.length - 1)); setShow(false); }
      else if (e.key === 'ArrowLeft') { setI((x) => Math.max(x - 1, 0)); setShow(false); }
      else if (e.key === 'f' || e.key === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
      else if (e.key === ' ') { e.preventDefault(); setShow((s) => !s); }
      else if (e.key === 'n' || e.key === 'N') { setSt((p) => pick(p)); setShow(false); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  const s = SLIDES[i], [name, ...lines] = STATIONS[st];

  return (
    <main style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: '4vw', background: 'radial-gradient(120% 90% at 50% 100%,#243055,#0B1020 70%)', color: '#F7F0E6', fontFamily: "'Noto Sans KR',system-ui,sans-serif", wordBreak: 'keep-all' }}>
      <style>{'body{margin:0;background:#0B1020}'}</style>
      <div>
        <p style={{ margin: 0, fontSize: 'min(2.2vw,28px)', letterSpacing: '.3em', color: '#F4B968', fontWeight: 700 }}>{i < SLIDES.length - 1 ? `ROUND ${i + 1}` : '광화문연가'}</p>
        <h1 style={{ margin: '2vw 0 0', fontSize: s.subway ? 'min(7vw,96px)' : 'min(11vw,160px)', lineHeight: 1.2, fontWeight: 900 }}>{s.title}</h1>
        {s.sub && <p style={{ margin: '2vw 0 0', fontSize: 'min(3.2vw,44px)', color: '#A7AFC4' }}>{s.sub}</p>}
        {s.subway && <div style={{ marginTop: '3vw' }}>
          <p style={{ margin: 0, fontSize: 'min(12vw,180px)', fontWeight: 900, color: '#F4B968' }}>{name}</p>
          <div style={{ marginTop: '2vw', minHeight: 'min(9vw,120px)', display: 'flex', gap: '1.5vw', justifyContent: 'center', flexWrap: 'wrap' }}>
            {show && lines.map((l) => <span key={l} style={{ background: COLOR[l], color: '#fff', borderRadius: 999, padding: '.4vw 2.4vw', fontSize: 'min(5vw,72px)', fontWeight: 900 }}>{/^\d$/.test(l) ? `${l}호선` : l}</span>)}
          </div>
        </div>}
      </div>
      <p style={{ position: 'fixed', bottom: 12, right: 16, margin: 0, fontSize: 12, color: '#6B7390' }}>← → 넘기기 · F 전체화면{s.subway ? ' · Space 정답 · N 다음 역' : ''}</p>
    </main>
  );
}
