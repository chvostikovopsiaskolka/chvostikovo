export function chipCandidates(lines) {
  const values = new Set();
  for (const raw of lines) {
    for (const match of String(raw).matchAll(/(?<![\p{L}\p{N}])\d(?:[ \t-]*\d)*(?![\p{L}\p{N}])/gu)) {
      const n = match[0].replace(/[ \t-]/g, "");
      if (/^[0-9]{15}$/.test(n)) values.add(n);
    }
  }
  return [...values];
}
