// Server-only: the shared access code never ships to the browser.
export function isValidAccessCode(code: string) {
  const expected = process.env["FORMA_ACCESS_CODE"] || "623501";
  return code.length === expected.length && code === expected;
}
