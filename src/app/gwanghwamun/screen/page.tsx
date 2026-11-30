import { isHost } from '../../../lib/server/auth';
import Screen from './ScreenClient';

// 진행자(관리자 로그인)만 조작할 수 있다. 참가자가 주소를 열면 진행자가 넘기는 대로 보기만 한다.
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  const n = Number(r);
  return <Screen host={await isHost()} start={Number.isInteger(n) && n >= 1 && n <= 6 ? n : null} />;
}
