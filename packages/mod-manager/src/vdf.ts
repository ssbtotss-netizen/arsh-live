/** محلل Valve KeyValues (VDF/ACF) النصي المستخدم في ملفات Steam */
export type Vdf = { [k: string]: string | Vdf };

export function parseVdf(text: string): Vdf {
  let i = 0;
  const n = text.length;
  const skip = () => {
    for (;;) {
      while (i < n && /\s/.test(text[i])) i++;
      if (text[i] === '/' && text[i + 1] === '/') {
        while (i < n && text[i] !== '\n') i++;
        continue;
      }
      break;
    }
  };
  const str = (): string => {
    skip();
    if (text[i] === '"') {
      i++;
      let out = '';
      while (i < n && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < n) {
          const c = text[i + 1];
          out += c === 'n' ? '\n' : c === 't' ? '\t' : c;
          i += 2;
        } else out += text[i++];
      }
      i++;
      return out;
    }
    let out = '';
    while (i < n && !/[\s{}"]/.test(text[i])) out += text[i++];
    return out;
  };
  const obj = (): Vdf => {
    const o: Vdf = {};
    for (;;) {
      skip();
      if (i >= n || text[i] === '}') {
        i++;
        return o;
      }
      const key = str();
      skip();
      if (text[i] === '{') {
        i++;
        o[key] = obj();
      } else o[key] = str();
    }
  };
  return obj();
}
