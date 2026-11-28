'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Character } from '../../../components/Character';
import { Icon } from '../../../components/Icon';
import { IdealCloud } from '../../../components/IdealCloud';
import { api } from '../../../lib/api';
import { IDEAL, IDEAL_SAMPLE } from '../../../lib/domain/ideal';
import { ho } from '../../../lib/domain/lounge';
import { PALETTE, phrases, typeName } from '../../../lib/domain/loveType';
import type { Shape } from '../../../lib/domain/register';
import type { LoungeView } from '../../../lib/server/lounge';
import { TeamCard, TeamChat, useTeam } from './TeamBox';

/** 누를 때마다 통통 / 흔들 / 찌그러짐을 돌아가며, 하트가 떠오른다. */
function Poke({ children }: { children: React.ReactNode }) {
  const [n, setN] = useState(0);
  return (
    <button type="button" className="poke" aria-label="캐릭터 톡 건드리기" onClick={() => setN((x) => x + 1)}>
      <span key={n} className={`poke-in${n ? ` a${(n - 1) % 3}` : ''}`}>{children}</span>
      {n > 0 && <i key={`h${n}`} className="poke-heart" aria-hidden="true">♥</i>}
    </button>
  );
}

/** 손가락으로 끌어서 옮기기. 조금만 움직였으면 그냥 톡 건드린 것으로 둔다. 위치는 이 폰에서만 바뀐다. */
function Drag({ className, style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [on, setOn] = useState(false);
  const start = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);
  return (
    <div className={`drag${on ? ' on' : ''}${className ? ` ${className}` : ''}`} style={{ ...style, translate: `${pos.x}px ${pos.y}px` }}
      onPointerDown={(e) => { start.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); setOn(true); }}
      onPointerMove={(e) => {
        const s = start.current; if (!s) return;
        const dx = e.clientX - s.px, dy = e.clientY - s.py;
        if (!s.moved && Math.hypot(dx, dy) < 6) return;
        s.moved = true; setPos({ x: s.x + dx, y: s.y + dy });
      }}
      onPointerUp={() => setOn(false)} onPointerCancel={() => setOn(false)}
      onClickCapture={(e) => { if (start.current?.moved) { e.stopPropagation(); e.preventDefault(); } start.current = null; }}>
      {children}
    </div>
  );
}

/** 준비사항을 닫았는지 이 폰에 적어두는 키. 체크 방식으로 바뀌어서 이미 닫은 폰에도 한 번 더 뜨게 2로 올렸다 */
export const prepKey = (slug: string) => `fl_prep2_${slug}`;

const PREP: [string, string?][] = [
  ['겉옷과 가방은 중앙 테이블에 놓거나 호스트에게 맡겨요.', '남성분들은 자리를 이동해야 해서 맡기는 게 편해요!'],
  ['마주한 분과 대화 나누고 계시면, 잠시 대기 후 진행합니다.'],
  ['음료는 무제한으로 리필 가능합니다.'],
  ['화장실은 한 곳이에요.', '쉬는 시간에 붐비고 수압이 약해서, 미리 해결하고 오시는 걸 추천합니다.'],
];

/** 등록을 마치고 라운지에 처음 들어오면 한 번 뜨는 준비사항. '확인했어요'를 체크해야 닫히고, 그 뒤로 이 폰에서는 다시 안 뜬다 (아래 링크로 다시 볼 수 있다). */
function Prep({ onClose }: { onClose: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <>
      <div className="dim" />
      <div className="sheet prep" role="dialog" aria-modal="true" aria-labelledby="prep-t">
        <div className="grab" />
        <p className="prep-eb">BEFORE YOU COME</p>
        <h3 id="prep-t">준비 사항</h3>
        <p className="ds">오셔서 이렇게 준비해 주세요</p>
        <ol>{PREP.map(([t, sub], i) => <li key={t}><em>{String(i + 1).padStart(2, '0')}</em><b>{t}</b>{sub && <small>{sub}</small>}</li>)}</ol>
        <button type="button" className={`agree${ok ? ' on' : ''}`} onClick={() => setOk(!ok)} aria-pressed={ok}><span className="chk" />위 내용을 모두 확인했어요</button>
        <button className="btn" disabled={!ok} onClick={onClose}>라운지로 가기</button>
      </div>
    </>
  );
}

export default function Lounge({ slug, initial, when, loveType, onEdit, double = false }: { slug: string; initial: LoungeView; when: string; loveType: number; onEdit: () => void; double?: boolean }) {
  const [v, setV] = useState(initial);
  const me = v.cards.find((c) => c.me)!;
  const others = v.cards.filter((c) => !c.me);
  // 둘러앉을 자리: 내 양옆 2명 → 위 4명 → 남는 사람은 왼쪽·오른쪽 번갈아
  const rest = others.slice(2), sides = rest.slice(4);
  const ring = { b: others.slice(0, 2), t: rest.slice(0, 4), l: sides.filter((_, i) => i % 2 === 0), r: sides.filter((_, i) => i % 2 === 1) };
  // 오른쪽에 앉은 사람은 좌우를 뒤집어 가운데를 바라보게
  const person = (c: LoungeView['cards'][number], flip = false) => {
    const i = others.indexOf(c);
    return (
      <Drag key={c.id} className="lg-p" style={{ animationDelay: `${-(i * 0.7) % 4}s` }}>
        <Poke><Character shape={c.shape as Shape} color={c.color} acc={c.prop} size={60} delay={i * 0.9} flip={flip} /></Poke>
        {c.number != null && <b className="lg-ho2">{ho(c.gender, c.number)}</b>}
      </Drag>
    );
  };

  const refresh = useCallback(async () => {
    const j = await api<{ view: LoungeView }>(`/api/e/${slug}/lounge`);
    if (j.ok && j.view) setV(j.view);
  }, [slug]);

  // shortcut: 4초마다 새로 읽는다. 라운드 타이머 단계(계획서 Task 7)에서 Supabase 실시간 신호로 바꾸기.
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && refresh(), 4000);
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [refresh]);

  const before = v.phase === 'before';
  const [prep, setPrep] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false); // 컬러칩을 누르면 유형 풀이
  useEffect(() => { try { if (!localStorage.getItem(prepKey(slug))) setPrep(true); } catch { setPrep(true); } }, [slug]);
  const closePrep = () => { setPrep(false); try { localStorage.setItem(prepKey(slug), '1'); } catch {} };

  // 더블 라운지 시작 전: 모임 이틀 전부터 둘만의 채팅방이 열리고(라운지는 아직 안 보임), 당일 호스트가 '라운지'를 누르면 라운지가 보인다.
  // 채팅방은 화면 전체로 열고 기록(#chat)을 하나 쌓아서, 뒤로 가기 한 번 → 라운지(또는 대기 화면), 한 번 더 → 이전 화면(홈).
  const { team, reload, screen, chatFrom } = useTeam(slug, double);
  const showLounge = !double || !before || screen === 'lounge';
  const [chat, setChat] = useState(false); // 라운지 전(채팅방 단계)의 전체 화면 채팅
  const [mini, setMini] = useState(false); // 라운지 안의 작은 채팅창
  const openMini = () => { setMini(true); setTimeout(() => document.getElementById('lg-chat')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); };
  const seen = useRef<boolean | undefined>(undefined); // 처음 확인했을 때 팀이 있었나
  const was = useRef<string | undefined>(undefined); // 지난번 화면
  const openChat = useCallback(() => {
    if (location.hash !== '#chat') history.pushState({ chat: 1 }, '', '#chat');
    setChat(true); scrollTo(0, 0);
  }, []);
  const closeChat = useCallback(() => (location.hash === '#chat' ? history.back() : setChat(false)), []);
  useEffect(() => {
    const onPop = () => setChat(location.hash === '#chat');
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);
  // 채팅방이 열린 동안: 들어왔을 때, 파트너가 막 정해졌을 때, 채팅방이 막 열렸을 때 채팅방으로.
  // 호스트가 라운지를 열면(당일) 라운지로. 대화가 시작된 뒤에는 라운지가 먼저 뜨고, 채팅은 가운데 카드로 연다.
  useEffect(() => {
    if (!double || team === undefined || screen === undefined) return;
    const first = seen.current === undefined, had = seen.current, prev = was.current;
    seen.current = !!team; was.current = screen;
    if (screen === 'chat' && team) { if (first || had === false || prev !== 'chat') openChat(); }
    else if (screen === 'lounge' && prev === 'chat' && chat) closeChat(); // 당일 호스트가 라운지를 열면 라운지로 (채팅은 라운지 안 작은 창으로)
    else if (first && location.hash === '#chat') { history.replaceState(null, '', location.pathname + location.search); setChat(false); }
  }, [double, team, screen, chat, openChat, closeChat]);
  // 새로고침했는데 주소에 #chat만 남아 있으면 라운지가 기본
  useEffect(() => { if (!double && location.hash === '#chat') history.replaceState(null, '', location.pathname + location.search); }, [double]);

  if (double && chat && team && !showLounge) return <TeamChat slug={slug} team={team} reload={reload} onBack={closeChat} />;

  return (
    <main className="lounge">
      <div className="lg-top">
        {double ? <span /> : <a href="/" className="lg-home"><Icon name="back" />홈</a>} {/* 광화문(더블)은 별개 페이지처럼: 홈 없음 */}
        {before && <button className="lnk" style={{ margin: 0 }} onClick={onEdit}>내 소개 수정</button>}
      </div>
      <header className="lg-head">
        <p>{double ? 'DOUBLE LOUNGE' : 'ROTATION LOUNGE'}</p>
        {showLounge
          ? <h1>오늘의 라운지{before && <em className="lg-soon">곧 시작합니다</em>}</h1>
          : <h1>나의 파트너</h1>}
        <span>{when} · 여 {v.counts.f} · 남 {v.counts.m}</span>
      </header>

      {/* 더블 라운지 당일 전: 라운지 대신 파트너 카드(채팅방 입구)만 */}
      {!showLounge && <div className="lg-pre">
        <TeamCard team={team} onOpen={openChat} chatFrom={screen === 'wait' ? chatFrom : undefined} />
      </div>}

      {/* 더블 라운지: 둘만의 채팅방을 가운데 두고 사람들이 빙 둘러앉는다. 나는 아래 가운데. 이상형 키워드는 그 아래. */}
      {showLounge && <section className="lg-ring">
        <div className="lg-side t">{ring.t.map((c, i) => person(c, i >= ring.t.length / 2))}</div>
        <div className="lg-side l">{ring.l.map((c) => person(c))}</div>
        <div className="lg-mid">
          {double ? <TeamCard team={team} onOpen={() => (mini ? setMini(false) : openMini())} /> : before ? <IdealCloud lists={IDEAL} sample={IDEAL_SAMPLE} /> : null}
          {others.length === 0 && <p className="empty" style={{ padding: '16px 0' }}>다른 분들이 들어오는 중이에요</p>}
        </div>
        <div className="lg-side r">{ring.r.map((c) => person(c, true))}</div>
        <div className="lg-side b">
          {ring.b.slice(0, 1).map((c) => person(c))}
          <div className="lg-me">
            <small>나</small>
            <Drag><Poke><Character shape={me.shape as Shape} color={me.color} acc={me.prop} size={92} /></Poke></Drag>
            {me.number != null && <b className="lg-ho">{ho(me.gender, me.number)}</b>}
          </div>
          {ring.b.slice(1).map((c) => person(c, true))}
        </div>
      </section>}

      {/* 라운지 안에서 조그맣게 열리는 둘만의 채팅창 */}
      {showLounge && double && mini && team && <div id="lg-chat" className="lg-chat"><TeamChat mini slug={slug} team={team} reload={reload} onBack={() => setMini(false)} /></div>}

      {showLounge && double && before && <div className="lg-idc"><IdealCloud lists={IDEAL} sample={IDEAL_SAMPLE} /></div>}

      <div className="ft">
        <button type="button" className={`lg-mine${typeOpen ? ' open' : ''}`} aria-expanded={typeOpen} onClick={() => setTypeOpen(!typeOpen)}>
          <span className="lg-mine-row">
            <span className="orb" style={{ ['--c' as string]: PALETTE[loveType], width: 28, height: 28, margin: 0, animation: 'none', flex: 'none' }} aria-hidden="true" />
            <span>나는 <b>{typeName(loveType)}</b></span>
            <small>{typeOpen ? '접기' : '풀이 보기'}</small>
          </span>
          {typeOpen && <span className="lg-mine-why">{phrases(loveType).map((p) => <span key={p}>{p}</span>)}</span>}
        </button>
        {me.number != null && before && !double && (
          <div className="lg-seat"><b>{ho(me.gender, me.number)}</b><span>첫 대화는 <em>{me.number}번 테이블</em>에서 시작해요</span></div>
        )}
        {!before && <p className="ds" style={{ margin: 0, textAlign: 'center' }}>{me.number == null ? '호 번호가 아직 없어요 · 진행자에게 알려주세요' : '곧 호스트가 첫 만남을 시작해요'}</p>}
      </div>
      {prep && <Prep onClose={closePrep} />}
    </main>
  );
}
