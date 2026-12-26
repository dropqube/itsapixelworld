/** Art der Tonne: was in der Einrichtung gewählt wurde, sonst geraten aus Stichwörtern im Kalendereintrag */
export const BIN_KINDS = ['organic', 'paper', 'packaging', 'residual'] as const;
export type BinKind = (typeof BIN_KINDS)[number];
const ORGANIC = /bio|organi|org[âá]n|food|garden|compost|grün|\bgft\b|madaffald|matavfall|пищев|органи|厨余/i;
const PACKAGING = /gelb|wertstoff|verpackung|recycl|plast|packag|yellow|\bpmd\b|emball|envase|imballag|embalag|förpack|pakkauks|muovi|упаков|可回收/i;
const PAPER = /pap[ieí]|paper|papper|cardboard|\bcarta\b|бумаг|纸/i;
export const detectBinKind = (n: string): BinKind => (ORGANIC.test(n) ? 'organic' : PACKAGING.test(n) ? 'packaging' : PAPER.test(n) ? 'paper' : 'residual');

let chosen: Record<string, BinKind> = {};
export const setBinKinds = (kinds: Record<string, BinKind>) => { chosen = kinds; };
export const binKind = (n: string): BinKind => (Object.hasOwn(chosen, n) ? chosen[n] : detectBinKind(n));
/** Name der Tonne ohne den Zusatz in Klammern, so wie er im Haus steht */
export const binName = (summary: unknown) => String(summary).replace(/ \(.*\)/, '');
