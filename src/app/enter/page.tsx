import type { Metadata } from 'next';
import EnterCard from '../EnterCard';

export const metadata: Metadata = { title: '입장하기 · 플러팅 라운지', robots: { index: false } };

/** 승인 안내 문자에 넣는 링크: 번호만 넣으면 바로 라운지(연애 가치관 → 이상형 월드컵)로 들어간다 */
export default function Enter() {
  return (
    <main className="lp">
      <section className="lp-sec lp-steps" style={{ paddingTop: 48 }}>
        <h1 style={{ fontSize: 24, marginBottom: 8 }}>승인되었어요 🎉</h1>
        <p style={{ marginBottom: 20 }}>신청할 때 쓴 휴대폰 번호를 입력하고 들어가세요.</p>
        <EnterCard />
      </section>
    </main>
  );
}
