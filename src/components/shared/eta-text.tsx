export function EtaText({ eta }: { eta: string }) {
  const date = new Date(eta);
  if (!Number.isFinite(date.getTime())) return <span>ETA unavailable</span>;
  return <time dateTime={eta}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(date)} UTC</time>;
}
