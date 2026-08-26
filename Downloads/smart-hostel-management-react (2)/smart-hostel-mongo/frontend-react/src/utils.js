export function fmtDate(s) {
  if (!s) return '';
  return new Date(s).toLocaleString();
}

export function fmtStatus(s) {
  return (s || '').replace(/_/g, ' ');
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
