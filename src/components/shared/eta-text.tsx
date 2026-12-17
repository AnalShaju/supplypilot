export function formatShipmentDate(value: string, includeSeconds = false) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: includeSeconds ? "medium" : "short",
    timeZone: "UTC",
  }).format(date) + " UTC";
}

export function EtaText({ eta }: { eta: string }) {
  return <time dateTime={eta}>{formatShipmentDate(eta)}</time>;
}
