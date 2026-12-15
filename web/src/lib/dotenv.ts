/**
 * Reads a .env file the way dotenv does: `NAME=value` lines, `export ` in
 * front allowed, `#` comments, values in single, double or back quotes
 * (double quotes may span lines and know \n), and a ` #` comment after an
 * unquoted value. Later lines win over earlier ones with the same name.
 */
export const parseDotenv = (text: string): [string, string][] => {
  const vars = new Map<string, string>()
  // Spaces and tabs only around `=`: a line break there would run into the next line.
  const line = /^[ \t]*(?:export[ \t]+)?([\w.-]+)[ \t]*=[ \t]*('(?:\\'|[^'])*'|"(?:\\"|[^"])*"|`(?:\\`|[^`])*`|[^#\n]*)?[ \t]*(?:#.*)?$/gm
  for (const match of text.replace(/\r\n?/g, '\n').matchAll(line)) {
    const name = match[1]!
    let value = (match[2] ?? '').trim()
    const quote = value[0]
    if ((quote === '"' || quote === "'" || quote === '`') && value.endsWith(quote) && value.length >= 2) {
      value = value.slice(1, -1)
      if (quote === '"') value = value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\"/g, '"')
    }
    vars.set(name, value)
  }
  return [...vars]
}
