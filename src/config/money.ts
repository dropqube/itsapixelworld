/* Tarife aus der Einrichtung */
import { locale } from '../i18n';
import { config, site } from './store';

export const priceImport = () => config.options.priceImport;

/** vermiedener Netzbezug plus Vergütung */
export const savings = (ownKwh: number, exportKwh: number) => ownKwh * config.options.priceImport + exportKwh * config.options.priceExport;

export const money = (v: number, digits = v >= 100 ? 0 : 2) =>
  v.toLocaleString(locale, { style: 'currency', currency: site.currency, maximumFractionDigits: digits, minimumFractionDigits: digits });
export const currencySign = () => money(0, 0).replace(/[\d\s.,]/g, '');
