'use client';
const fit = { textWrap: 'balance', wordBreak: 'keep-all' } as const;

/** 테이블 안에서 하는 게임 (라운드 2·4). 카드를 누르면 다음 카드 */
export default function TableGame({ round, name, how, cards, idx, onNext }: { round: number; name: string; how: string; cards: string[]; idx: number; onNext: () => void }) {
  return (
    <div style={{ width: 'min(90vw,140vh)' }}>
      <p style={{ margin: 0, fontSize: 'min(1.8vw,24px)', letterSpacing: '.3em', color: '#F4B968', fontWeight: 700 }}>ROUND {round} · 테이블 게임</p>
      <h1 style={{ margin: '.8vw 0 0', fontSize: 'min(6vw,88px)', fontWeight: 900 }}>{name}</h1>
      <p style={{ margin: '1vw 0 2.4vw', fontSize: 'min(2.4vw,34px)', color: '#A7AFC4', ...fit }}>{how}</p>
      <div onClick={onNext} style={{ cursor: 'pointer', background: '#F7F0E6', color: '#1B2038', borderRadius: 14, padding: 'min(6vw,9vh) 5vw', boxShadow: '0 2vw 5vw rgba(0,0,0,.5)', minHeight: 'min(22vw,30vh)', display: 'grid', placeItems: 'center' }}>
        <p style={{ margin: 0, fontSize: 'min(4.6vw,70px)', fontWeight: 900, lineHeight: 1.4, ...fit }}>{cards[idx % cards.length]}</p>
      </div>
      <p style={{ margin: '1.6vw 0 0', fontSize: 'min(1.8vw,24px)', color: '#6B7390' }}>카드 {(idx % cards.length) + 1} / {cards.length} · 카드를 누르거나 Space 로 다음 카드</p>
    </div>
  );
}
