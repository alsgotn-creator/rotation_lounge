'use client';
import { useState } from 'react';
import { PRICE, won } from './config';

/** 사진을 긴 변 1080px JPEG로 줄인다 (Vercel 요청 4.5MB 제한 안에 2장이 들어가게). 못 읽는 형식이면 원본 그대로 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/jpeg', 0.8));
  } catch { return file; }
}

/** 광화문연가 신청서: 성별 · 이름 · 나이 · 직업 · MBTI · 연락처 · 이상형 · 호스트에게 · 사진 1~2장. 입금은 수락 뒤에 안내한다 */
export default function ApplyForm() {
  const [gender, setGender] = useState<'f' | 'm' | ''>('');
  const [drink, setDrink] = useState('');
  const [agree, setAgree] = useState({ privacy: false, refund: false });
  const [photos, setPhotos] = useState<(File | null)[]>([null, null]);
  const [previews, setPreviews] = useState(['', '']);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');

  const pick = (i: number, f: File | null) => {
    setErr('');
    if (previews[i]) URL.revokeObjectURL(previews[i]);
    const url = f ? URL.createObjectURL(f) : '';
    setPhotos((p) => p.map((x, j) => (j === i ? f : x)));
    setPreviews((p) => p.map((x, j) => (j === i ? url : x)));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('');
    if (!gender) return setErr('성별을 골라주세요.');
    if (!photos[0]) return setErr('얼굴이 나온 사진을 1장 이상 올려주세요.');
    if (!drink) return setErr('당일 음주 여부를 골라주세요.');
    if (!agree.privacy) return setErr('개인정보 수집·이용에 동의해주세요.');
    if (!agree.refund) return setErr('환불 정책에 동의해주세요.');
    const fd = new FormData(e.currentTarget);
    fd.set('gender', gender);
    // 음주 여부와 동의 기록을 둘 칸이 아직 없어서 호스트가 보는 글 뒤에 붙인다
    // shortcut: applications 에 drink·consent 칸이 생기면 따로 보내기
    fd.set('message', `${String(fd.get('message') ?? '').trim()}
[음주] ${drink === 'y' ? '마셔요' : '안 마셔요'} · [동의] 개인정보·환불정책`.trim());
    fd.set('from', new URLSearchParams(location.search).get('from') ?? ''); // 리틀리 링크는 ?from=insta
    const imgs = await Promise.all(photos.filter((p): p is File => !!p).map(shrink));
    if (imgs.reduce((n, b) => n + b.size, 0) > 4_200_000) return setErr('사진이 너무 커요. 다른 사진을 골라주세요.');
    fd.set('photo', imgs[0], 'photo.jpg');
    if (imgs[1]) fd.set('photo2', imgs[1], 'photo2.jpg');
    setBusy(true);
    try {
      const r = await fetch('/api/gwanghwamun/apply', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({ ok: false, message: '잠시 뒤에 다시 시도해주세요.' }));
      if (!j.ok) setErr(j.message ?? '잠시 뒤에 다시 시도해주세요.');
      else setDone(j.statusToken);
    } catch { setErr('보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해주세요.'); }
    setBusy(false);
  };

  if (done) return (
    <div className="gdone" role="status">
      <b>신청서가 도착했어요</b>
      <p>호스트가 한 분 한 분 직접 보고 수락해요.<br />입금계좌는 모임 수락 후 안내드려요.</p>
      <a className="gbtn" href={`/status/${done}`}>내 신청 상태 보기</a>
      <small>이 링크를 저장해두면 언제든 결과를 확인할 수 있어요.</small>
    </div>
  );

  return (
    <form className="gform" onSubmit={submit} noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <fieldset>
        <legend>성별</legend>
        <div className="seg">
          {([['f', '여성'], ['m', '남성']] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={gender === v} onClick={() => setGender(v)}>{l}</button>)}
        </div>
      </fieldset>
      <p className="qn">1. 기본 정보</p>
      <div className="two">
        <label><span>이름</span><input name="name" required maxLength={20} autoComplete="name" /></label>
        <label><span>나이 (한국 나이)</span><input name="age" required inputMode="numeric" maxLength={2} placeholder="예: 29" /></label>
      </div>
      <div className="two">
        <label><span>직업 또는 회사</span><input name="job" required maxLength={30} placeholder="예: IT 기획 / OO회사" /></label>
        <label><span>MBTI</span><input name="mbti" maxLength={4} autoCapitalize="characters" placeholder="예: ENFP" /></label>
      </div>
      <label><span>키 (선택)</span><input name="traits" inputMode="numeric" maxLength={10} placeholder="예: 175" /></label>
      <label><span>휴대폰 번호</span><input name="phone" type="tel" required inputMode="tel" maxLength={13} autoComplete="tel" placeholder="010-1234-5678" /></label>
      <div className="two">
        <label><span>본인의 이상형</span><textarea name="ideal" required maxLength={200} rows={4} placeholder="끌리는 사람을 편하게 적어주세요" /></label>
        <label><span>간단한 자기소개와 참여하고 싶은 이유가 있으실까요?</span><textarea name="message" required maxLength={300} rows={4} placeholder="편하게 적어주세요" /></label>
      </div>

      <p className="qn">2. 얼굴이 나온 사진 (1~2장)</p>
      <div className="two">
        {[0, 1].map((i) => (
          <label className="file" key={i}>
            {previews[i] ? <img src={previews[i]} alt={`올린 사진 ${i + 1} 미리보기`} /> : <span>{i === 0 ? '사진 1 (필수)' : '사진 2 (선택)'}</span>}
            <input type="file" accept="image/*" onChange={(e) => pick(i, e.target.files?.[0] ?? null)} />
          </label>
        ))}
      </div>

      <label><span className="qn">3. 마주치고 싶지 않은 사람의 뒷번호를 입력해주세요 (선택)</span>
        <input name="avoidTails" inputMode="numeric" maxLength={40} placeholder="휴대폰 뒷번호 4자리, 여러 명이면 쉼표로 (예: 1234, 5678)" /></label>

      <p className="qn">유의사항</p>
      <ul className="notes">
        <li>광화문, 종각, 을지로 직장인만 참여 가능합니다 (명함 랜덤확인 예정)</li>
        <li>입금계좌는 모임 수락 후 안내드려요. 참가비는 {won(PRICE)}이에요. 입금해주셔야 참가 신청됩니다.</li>
      </ul>
      <fieldset>
        <legend className="qn">당일 음주 하시나요?</legend>
        <div className="seg">
          {([['y', '맥주 마셔요'], ['n', '안 마셔요']] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={drink === v} onClick={() => setDrink(v)}>{l}</button>)}
        </div>
        <p className="fine">이번 모임에서는 참가자분들을 위해 맥주를 준비할 예정이에요. (제로콜라·생수 가능)<br />※ 다과 및 주류 수량 파악을 위한 단순 참고용이며, 선정 결과와는 무관합니다.</p>
      </fieldset>

      <details>
        <summary>개인정보 수집·이용 동의 (필수)</summary>
        <p>
          수집 항목: 성함, 성별, 출생연도, 연락처, 인스타그램 아이디, 직군, 근무 지역, 신청서 답변, 연애 가치관·프로필<br />
          이용 목적: 참가자 선정, 입금 확인, 안내 문자 발송, 사전채팅 및 파트너 구성, 모임 운영<br />
          보유 기간: 모임 종료 후 7일 이내 파기 (관계 법령상 보관이 필요한 기록은 해당 기간만 보관)<br />
          동의를 거부할 수 있으나, 거부 시 신청이 어렵습니다.
        </p>
      </details>
      <label className="agree"><input type="checkbox" checked={agree.privacy} onChange={(e) => setAgree((a) => ({ ...a, privacy: e.target.checked }))} /><span>개인정보 수집·이용에 동의합니다 (필수)</span></label>

      <details>
        <summary>참가비 환불 정책 동의 (필수)</summary>
        <p>
          모임 7일 전(12/4 금)까지: 100% 환불<br />
          모임 5일 전(12/6 일)까지: 50% 환불<br />
          모임 4일 전(12/7 월)부터: 환불 불가<br />
          노쇼 및 당일 취소: 환불 불가<br />
          주최 측 사정(최소 인원 미달 포함)으로 취소 시 전액 환불<br />
          환불 요청은 인스타그램 DM으로 접수합니다.<br />
          관계 법령에 따른 청약철회 권리는 위 정책에 우선합니다.
        </p>
      </details>
      <label className="agree"><input type="checkbox" checked={agree.refund} onChange={(e) => setAgree((a) => ({ ...a, refund: e.target.checked }))} /><span>환불 정책을 확인했고 동의합니다 (필수)</span></label>

      {err && <p className="ferr" role="alert">{err}</p>}
      <button className="gbtn p" disabled={busy}>{busy ? '보내는 중…' : '지금 신청하기'}</button>
    </form>
  );
}
