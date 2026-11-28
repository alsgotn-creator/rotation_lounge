'use client';
import { useState } from 'react';
import { Character } from '../../../components/Character';
import { Icon } from '../../../components/Icon';
import { api } from '../../../lib/api';
import { ho } from '../../../lib/domain/lounge';
import type { Shape } from '../../../lib/domain/register';
import type { PlayView } from '../../../lib/server/play';
import { Reveal } from './Round';

/** 최종 선택: 이성 전원의 캐릭터를 3열로. 0명도 가능, 단계가 끝나기 전까지 고칠 수 있다. */
export default function Choice({ slug, view, onSaved, onPaper }: { slug: string; view: PlayView; onSaved: () => void; onPaper: () => void }) {
  const choice = view.choice!;
  const [sel, setSel] = useState<string[]>(choice.picks);
  const [fire, setFire] = useState<string | null>(choice.brave ?? null); // 용기 카드는 한 장
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const rec = choice.rec;
  const [recSel, setRecSel] = useState<string[]>(rec?.mine ?? []);
  const [recMsg, setRecMsg] = useState('');
  // 파트너에게 추천: 누를 때마다 바로 저장 (파트너 화면엔 3초 안에 '파트너 추천'이 뜬다)
  const toggleRec = async (id: string) => {
    if (!rec) return;
    const next = recSel.includes(id) ? recSel.filter((x) => x !== id) : [...recSel, id];
    if (next.length > rec.max) return setRecMsg(`최대 ${rec.max}명까지 추천할 수 있어요`);
    const prev = recSel;
    setRecSel(next); setRecMsg('');
    const j = await api(`/api/e/${slug}/recommend`, { ids: next });
    if (!j.ok) { setRecSel(prev); setRecMsg(j.message ?? '다시 시도해주세요.'); }
  };
  const dirty = sel.length !== choice.picks.length || sel.some((id, i) => id !== choice.picks[i]) || fire !== (choice.brave ?? null);
  const saved = choice.done && !dirty;

  const partner = view.double ? view.team?.partner?.id : undefined;
  const mate = view.double && view.team?.partner?.gender === 'f' ? '여사친' : '남사친'; // 파트너를 부르는 말
  const recd = rec?.to ?? [];
  const locked = (id: string) => !!partner && !sel.includes(id) && (id === partner ? sel.length > 0 : sel.includes(partner));
  const toggle = (id: string) => {
    if (sel.includes(id)) { if (fire === id) setFire(null); return setSel(sel.filter((x) => x !== id)); }
    // 더블: 파트너 1명 또는 다른 이성 최대 2명. 파트너 + 다른 이성은 안 된다 (한쪽을 고르면 다른 쪽은 잠긴다)
    if (locked(id)) { setShake(true); setTimeout(() => setShake(false), 500); return setMsg(id === partner ? '다른 분을 골라서 파트너는 고를 수 없어요. 파트너를 고르려면 먼저 선택을 취소해주세요' : '파트너를 골라서 다른 분은 고를 수 없어요. 다른 분을 고르려면 파트너 선택을 취소해주세요'); }
    if (sel.length >= choice.max) { setShake(true); setMsg(`최대 ${choice.max}명까지 고를 수 있어요`); setTimeout(() => setShake(false), 500); return; }
    setMsg(''); setSel([...sel, id]);
  };
  const save = async () => {
    setBusy(true); setMsg('');
    const j = await api(`/api/e/${slug}/choices`, { ids: sel, brave: fire });
    setBusy(false);
    if (!j.ok) return setMsg(j.message ?? '다시 시도해주세요.');
    onSaved();
  };
  const fireP = choice.candidates.find((c) => c.id === fire);
  const person = info ? choice.candidates.find((c) => c.id === info) : null;

  return (
    <main className="chc">
      {!view.double && <div className="lg-top"><span className="logo">플러팅<i>.</i>라운지</span></div>}
      <header className="chc-head">
        <h1 className="q">마음이 간 분을<br />골라주세요</h1>
        {partner
          ? <p className="ds"><b>오늘의 파트너 1명</b>을 고르거나, <b>다른 이성 최대 2명</b>을 골라주세요. 파트너와 다른 이성을 함께 고를 수는 없어요. 서로 골랐다면 매칭해드려요.<br />아무도 고르지 않아도 괜찮아요.</p>
          : <p className="ds">최대 {choice.max}순위까지, 누른 순서대로 순위가 정해져요. 서로의 1·2순위가 겹치지 않아도 3순위끼리 서로 골랐다면 매칭해드려요.<br />아무도 고르지 않아도 괜찮아요.</p>}
        <p className="ds" style={{ marginTop: 6 }}>캐릭터 왼쪽 위 <b>ⓘ</b>를 누르면 그분의 정보를 볼 수 있어요.</p>
        <button className="lnk" onClick={onPaper}>롤링페이퍼 다시 보기</button>
        <span className={`chc-count${shake ? ' shake' : ''}`} aria-live="polite">{sel.length} / {choice.max}</span>
      </header>
      {rec && rec.options.length > 0 && <section className="chc-recbox">
        <b>파트너에게 추천하기</b>
        <p>채팅에서 들은 파트너의 이상형에 맞는 분을 골라주세요 (최대 {rec.max}명). 파트너 화면에 &lsquo;파트너 추천&rsquo;으로 살짝 보여요.</p>
        <div className="chc-recrow">
          {rec.options.map((o) => (
            <button key={o.id} className={recSel.includes(o.id) ? 'on' : ''} aria-pressed={recSel.includes(o.id)} onClick={() => toggleRec(o.id)}>
              <Character shape={o.shape as Shape} color={o.color} acc={o.prop} size={44} delay={(o.number ?? 0) * 0.5} />
              <b>{ho(o.gender, o.number)}</b>
            </button>
          ))}
        </div>
        {recMsg && <small role="alert">{recMsg}</small>}
      </section>}
      {recd.length > 0 && <p className="chc-recnote">✨ 내 {mate}이 추천해줬어요 <small>반짝이는 분을 확인해보세요</small></p>}
      <div className="chc-grid">
        {choice.candidates.map((c) => {
          const on = sel.includes(c.id), met = !!view.met[c.id];
          return (
            <div key={c.id} className={`chc-cell${on ? ' on' : ''}${locked(c.id) ? ' lock' : ''}${recd.includes(c.id) ? ' rec' : ''}`}>
              <button className="chc-pick" aria-pressed={on} aria-label={`${ho(c.gender, c.number)} ${on ? '선택 취소' : '선택'}`} onClick={() => toggle(c.id)}>
                {on && <span className="chc-heart" aria-hidden="true">{partner ? '♥' : `${sel.indexOf(c.id) + 1}순위`}</span>}
                {c.id === partner && <span className="chc-partner">파트너</span>}
                {recd.includes(c.id) && <span className="chc-rec">✨ {mate} 추천</span>}
                <Character shape={c.shape as Shape} color={c.color} acc={c.prop} size={72} delay={(c.number ?? 0) * 0.5} />
                <b>{ho(c.gender, c.number)}</b>
                <span>{c.keywords[0]}</span>
              </button>
              {on && !partner && <button className={`chc-fire${fire === c.id ? ' on' : ''}`} aria-pressed={fire === c.id} onClick={() => setFire(fire === c.id ? null : c.id)}>{fire === c.id ? '🔥 카드를 줬어요' : '🔥 카드 주기'}</button>}
              {met && <button className="chc-info" aria-label={`${ho(c.gender, c.number)} 정보 보기`} onClick={() => setInfo(c.id)}><Icon name="info" /></button>}
            </div>
          );
        })}
      </div>
      {!partner && <section className="chc-brave">
        <b>🔥 용기 카드 한 장</b>
        <p>고른 분 중 <em>딱 한 명</em>에게만 줄 수 있어요.<br />서로에게 카드를 줬다면, 오늘 끝나고 두 분만 따로 카페로 안내해드려요.</p>
        <small>카드가 엇갈리면 아무도 몰라요. 매칭은 그대로 문자로 알려드려요. 안 줘도 괜찮아요.</small>
        <span className="chc-brave-to">{fireP ? <>용기 카드는 <b>{ho(fireP!.gender, fireP!.number)}</b>에게 · 바꾸려면 다른 분의 🔥를 눌러요</> : sel.length ? '고른 분 아래 🔥 카드 주기를 눌러요' : '먼저 마음이 간 분을 골라주세요'}</span>
      </section>}
      {msg && <p role="alert" className="chc-msg">{msg}</p>}
      <div className="ft">
        <button className="btn" disabled={busy || saved} onClick={save}>{busy ? '저장하는 중…' : saved ? '✓ 선택을 마쳤어요 · 바꾸려면 다시 눌러요' : '선택 완료'}</button>
      </div>

      {person && <>
        <div className="dim" onClick={() => setInfo(null)} />
        <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="chc-t">
          <div className="grab" />
          <h3 id="chc-t">{ho(person.gender, person.number)}</h3>
          <p className="ds">대화하며 알게 된 정보예요.</p>
          <div style={{ marginTop: 14 }}><Reveal p={view.met[person.id]} fresh={false} kw={person.keywords} noInfo={view.double} /></div>
          <div className="btn2" style={{ marginTop: 16, gridTemplateColumns: '1fr 1.6fr' }}>
            <button className="btn sub" onClick={() => setInfo(null)}>닫기</button>
            <button className="btn" onClick={() => { toggle(person.id); setInfo(null); }}>{sel.includes(person.id) ? '선택 취소' : '이 분 고르기'}</button>
          </div>
        </div>
      </>}
    </main>
  );
}
