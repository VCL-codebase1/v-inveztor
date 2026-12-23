export function formatDdMmYyyy(dateIso: string | null | undefined): string {
  if (!dateIso) return "—";
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) return "—";
  const dd = String(parsed.getUTCDate()).padStart(2, "0");
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = String(parsed.getUTCFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

export function getPrincipalInitials(name: string): string {
  const [first, second] = (name || "").trim().split(/\s+/).filter(Boolean);
  if (first && second) return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  return (name || "PR").slice(0, 2).toUpperCase();
}
