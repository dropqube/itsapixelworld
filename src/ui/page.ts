/* Die festen Texte der Seite (index.html) in die gewählte Sprache setzen */
import { L, lang } from '../i18n';

const WEATHER_CHOICES = ['sunny', 'partlycloudy', 'cloudy', 'rainy', 'pouring', 'lightning-rainy', 'snowy', 'fog', 'windy'];

/** data-t="stats.day" setzt den Text, data-t-title und data-t-label die Attribute */
export function translatePage() {
  const text = (path: string) => path.split('.').reduce((o, k) => (o as Record<string, unknown>)[k], L as unknown) as string;
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = text(e.dataset.t!); });
  document.querySelectorAll<HTMLElement>('[data-t-title]').forEach((e) => { e.title = text(e.dataset.tTitle!); });
  document.querySelectorAll<HTMLElement>('[data-t-label]').forEach((e) => e.setAttribute('aria-label', text(e.dataset.tLabel!)));
  document.querySelector('#wxsel')!.innerHTML = `<option value="auto">${L.page.asMeasured}</option>` + WEATHER_CHOICES.map((c) => `<option value="${c}">${L.wx[c]}</option>`).join('');
}
