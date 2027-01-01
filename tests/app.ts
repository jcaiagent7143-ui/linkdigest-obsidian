/** The few things of the app that the tested files use, played. */
export interface Asked {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

interface Played {
  status: number;
  json?: unknown;
}

/** What was asked, and what the site answers next. An Error is a broken connection. */
export const site = { asked: [] as Asked[], answers: [] as (Played | Error)[] };

export async function requestUrl(asked: Asked): Promise<{ status: number; json: unknown }> {
  site.asked.push(asked);
  const next = site.answers.shift();
  if (!next) throw new Error(`nothing planned for ${asked.method} ${asked.url}`);
  if (next instanceof Error) throw next;
  return {
    status: next.status,
    get json() {
      if (next.json === undefined) throw new SyntaxError("not JSON");
      return next.json;
    },
  };
}
