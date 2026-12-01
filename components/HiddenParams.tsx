// Carries the current search params through a GET form, except the ones the form sets itself.
export function HiddenParams({ params, omit }: { params: Record<string, string>; omit: string[] }) {
  return Object.entries(params)
    .filter(([k]) => !omit.includes(k))
    .map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
}
