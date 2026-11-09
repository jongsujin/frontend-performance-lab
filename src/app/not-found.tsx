import Link from "next/link";

export default function NotFound() {
  return <main id="main"><p>404</p><h1>아직 없는 페이지입니다.</h1><Link href="/">실험실 홈으로</Link></main>;
}
