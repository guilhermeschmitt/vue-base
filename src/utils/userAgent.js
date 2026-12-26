// A ordem importa: Edge e Opera também dizem "Chrome", que também diz "Safari"; iOS diz "Mac OS".
const BROWSERS = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];
const SYSTEMS = [
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

const find = (list, text) => list.find(([pattern]) => pattern.test(text))?.[1];

/** `User-Agent` em palavras (`"Chrome on Windows"`), pra reconhecer um dispositivo numa lista. */
export function describeUserAgent(userAgent) {
  const browser = find(BROWSERS, userAgent ?? '');
  const system = find(SYSTEMS, userAgent ?? '');
  if (browser && system) return `${browser} on ${system}`;
  return browser || system || 'Unknown device';
}
