'use client';
import { useEffect, useState } from 'react';

const COLORS = ['#FFE66D', '#FF9EC4', '#8FE3C8', '#9CCBFF', '#FFB38A'];
const tilt = (n: number) => ((n * 37) % 7) - 3; // -3~3도, 항상 같은 값
const fit = { textWrap: 'balance', wordBreak: 'keep-all' } as const; // 몇 글자만 다음 줄에 남지 않게 균등하게 줄바꿈

export default function PostitGame({ round, items, open, done, onOpen, onClose }: { round: number; items: string[][]; open: number | null; done: number[]; onOpen: (n: number) => void; onClose: () => void }) {
  const [buf, setBuf] = useState('');
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (/^\d$/.test(e.key)) setBuf((b) => (b + e.key).slice(-2)); // 숫자 두 자리 입력 후 Enter
      else if (e.key === 'Enter' && buf) { const n = +buf; if (n >= 1 && n <= 25) onOpen(n); setBuf(''); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [buf, onOpen, onClose]);

  const item = open ? items[open - 1] : null;
  const balance = item && item.length === 2;
  return (
    <div style={{ width: 'min(92vw,92vh)' }}>
      <p style={{ margin: 0, fontSize: 'min(1.8vw,24px)', letterSpacing: '.3em', color: '#F4B968', fontWeight: 700 }}>ROUND {round}</p>
      <h1 style={{ margin: '.4vw 0 1.2vw', fontSize: 'min(3.4vw,5.4vh)', fontWeight: 900 }}>번호를 골라 포스트잇을 열어요 {buf && <span style={{ color: '#F4B968' }}> → {buf}</span>}</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '1vw' }}>
        {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => onOpen(n)} style={{
            aspectRatio: '4/3', border: 0, cursor: 'pointer', background: COLORS[n % 5], color: '#2B2B2B',
            fontFamily: "'Nanum Pen Script','Gaegu',cursive", fontSize: 'min(4.6vw,7vh)', fontWeight: 700,
            transform: `rotate(${tilt(n)}deg)`, boxShadow: '0 .6vw 1.2vw rgba(0,0,0,.45)', opacity: done.includes(n) ? 0.28 : 1,
            borderRadius: 3, transition: 'opacity .3s',
          }}>{n}</button>
        ))}
      </div>

      {item && open && (
        <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(5,8,18,.82)', display: 'grid', placeItems: 'center', zIndex: 10 }}>
          <div style={{ width: 'min(86vw,140vh)', minHeight: 'min(48vw,78vh)', background: COLORS[open % 5], color: '#2B2B2B', borderRadius: 6, boxShadow: '0 2vw 6vw rgba(0,0,0,.6)', transform: `rotate(${tilt(open) / 2}deg)`, display: 'grid', placeItems: 'center', padding: '7vw 4vw 4vw', position: 'relative', textAlign: 'center' }}>
            <span style={{ position: 'absolute', top: '1.6vw', left: '2.4vw', fontFamily: "'Nanum Pen Script',cursive", fontSize: 'min(5vw,8vh)' }}>No.{open}</span>
            {balance ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '2vw', width: '100%' }}>
                {[['A', item[0], 1], ['B', item[1], 3]].map(([k, t, c]) => (
                  <p key={k as string} style={{ margin: 0, gridColumn: c as number, gridRow: 1, fontSize: 'min(3.6vw,56px)', fontWeight: 900, lineHeight: 1.4, ...fit }}>
                    <span style={{ display: 'block', fontSize: '1.3em', color: 'rgba(0,0,0,.45)' }}>{k}</span>{t}
                  </p>
                ))}
                <span style={{ gridColumn: 2, gridRow: 1, fontSize: 'min(2.4vw,36px)', fontWeight: 900, opacity: .55 }}>VS</span>
              </div>
            ) : <p style={{ margin: 0, fontSize: item[0].length > 22 ? 'min(4.2vw,64px)' : 'min(5vw,76px)', fontWeight: 900, lineHeight: 1.4, maxWidth: '88%', ...fit }}>{item[0]}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
