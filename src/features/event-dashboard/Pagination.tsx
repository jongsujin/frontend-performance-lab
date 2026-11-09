export const PAGE_SIZE = 100;
export function Pagination({ page, count, onChange }: { page: number; count: number; onChange: (page: number) => void }) {
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const first = count ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(page * PAGE_SIZE, count);
  return <nav className="pagination" aria-label="이벤트 페이지">
    <p aria-live="polite">{first.toLocaleString("ko-KR")}–{last.toLocaleString("ko-KR")}행 / {count.toLocaleString("ko-KR")}건</p>
    <div><button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>이전 페이지</button><span aria-live="polite" data-testid="page-number">{page} / {totalPages} 페이지</span><button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>다음 페이지</button></div>
  </nav>;
}
