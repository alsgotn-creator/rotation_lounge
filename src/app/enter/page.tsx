import type { Metadata } from 'next';
import EnterCard from '../EnterCard';

export const metadata: Metadata = { title: '입장하기 · 광화문연가', robots: { index: false } };

/** 광화문 모임 전용 입장 링크: 번호만 넣으면 라운지(연애 가치관 → 이상형 월드컵)로 들어간다 */
export default function Enter() {
  return (
    <main className="lp" style={{ minHeight: '100svh', background: 'linear-gradient(rgba(10,12,24,.55),rgba(10,12,24,.8)),url(/gwanghwamun/enter-bg.png) center/cover' }}>
      <style>{'.lp:before{display:none}'}</style>
      <section style={{ position: 'relative', zIndex: 1, maxWidth: 440, margin: '0 auto', padding: '72px 24px 48px', textAlign: 'center' }}>
        <span className="lp-eyebrow" style={{ position: 'static', color: '#F4B968' }}>광화문연가 · ROTATION LOUNGE</span>
        <h1 style={{ margin: '14px 0 10px', fontSize: 28, fontWeight: 900, letterSpacing: '-.03em', color: '#fff' }}>승인되었어요 🎉</h1>
        <p style={{ margin: '0 0 28px', fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,.85)' }}>신청할 때 쓴 휴대폰 번호를<br />입력하고 들어가세요</p>
        <div style={{ textAlign: 'left' }}><EnterCard scope="gw" /></div>
      </section>
    </main>
  );
}
