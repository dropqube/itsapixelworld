/* Läuft hier noch eine alte Fassung? Home Assistant lässt Browser alles unter /local/ 31 Tage aufheben, nach einem Update käme die Seite sonst still aus dem
   Zwischenspeicher. Die kleine Datei mit der Kennung wird deshalb immer frisch geholt. Weicht sie ab, lädt die Seite einmal neu, höchstens einmal am Tag je Fassung. */
const own = () => document.querySelector<HTMLMetaElement>('meta[name="itsapixelworld-build"]')?.content ?? '';
export async function newerVersion(file: string, page: string, calm: () => boolean) {
  if (!/^https?:$/.test(location.protocol) || !own()) return;
  try {
    const r = await fetch(file, { cache: 'no-store' }); if (!r.ok) return;
    const build = ((await r.json()) as { build?: unknown }).build, mark = 'neu:' + file, [last, at] = (sessionStorage.getItem(mark) ?? '').split('|');
    if (typeof build !== 'string' || !build || build === own() || (last === build && Date.now() - Number(at) < 864e5) || !calm()) return;
    // zuerst merken: Ohne diesen Merker (kein Speicher) wird nie neu geladen, sonst drohte eine Schleife
    sessionStorage.setItem(mark, `${build}|${Date.now()}`);
    await Promise.all([fetch(location.href.split('#')[0], { cache: 'reload' }), fetch(page, { cache: 'reload' })]);
    if (calm()) location.reload();
  } catch { /* nicht erreichbar: später noch einmal */ }
}
/** beim Start, beim Zurückkommen und stündlich */
export function keepFresh(file: string, page: string, calm: () => boolean) {
  const look = () => void newerVersion(file, page, calm); look(); setInterval(look, 36e5);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); });
}
