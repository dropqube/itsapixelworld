/* Was die Szene über Erfolge und Post wissen muss */
import { D, H } from '../state';
import { keep } from './cloud';

/** läuft gerade eine Siegerehrung? (Zeitstempel von performance.now) */
export const party = { until: 0 };
export const partying = () => performance.now() < party.until;
/** Stufen der gewonnenen Pokale fürs Regal (3 = Gold) */
export const shelf: number[] = [];

const REPORT = 'ipwReport';
/** abends liegt der Tagesrückblick im Briefkasten, bis er gelesen ist */
export const reportReady = () => ((H % 24) + 24) % 24 >= 19 && localStorage.getItem(REPORT) !== D.base.toDateString();
export const reportRead = () => keep(REPORT, D.base.toDateString());
