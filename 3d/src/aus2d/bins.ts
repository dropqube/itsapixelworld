/* Kopie aus itsapixelworld 0.3.0 (MIT), src/bins.ts */
/** Art der Tonne: was in der Einrichtung gewählt wurde, sonst geraten aus Stichwörtern im Kalendereintrag */
export const BIN_KINDS = ['organic', 'paper', 'packaging', 'residual'] as const;
export type BinKind = (typeof BIN_KINDS)[number];
// Die Stichwörter sind an den Namen aus dem Projekt „Waste Collection Schedule“ gemessen. Verglichen wird ohne Akzente.
// Verneinung zuerst: „non recyclables“ ist Restmüll
const RESIDUAL = /(non|not|nicht|no|nao|ikke|ej|niet|nie)[- _]?(recycl|recicl|ricicl|differenz|recyk)|indifferenz/i;
const ORGANIC = new RegExp([
  // „Zbiórka“ heißt auf Polnisch nur Abfuhr
  '(?<!z)bio|organi|compost|kompost|food|garden|garten|yard|kitchen|\\b(leaf|leaves|brush|fogo|gft|umido)\\b|caddy|green[ _-]?waste|\\b(brown|braune?)\\b(?!.*glas)',
  'grun|gruen(gut|abf|schnitt)|strauch|\\bast(schnitt|werk)|baumschnitt|\\blaub|hacksel|haecksel',
  '(dechets?|residus) (verts?|vegeta)|vegeta|verdure|feuilles|alimentaire|alimentar|poda\\b|jardi[nm]|restos de comida',
  '^verde\\b|rifiut\\w* verd|ramagl|sfalci|potatur|tuin|groente|snoei|keuken',
  'tradgard|matavf|matrest|hageavf|haveaff|madaff|\\bmad\\b|puutarha|zielone\\b|kuchenn|zahrad|zold|zalios|zaliu',
  'пищев|органи|садов|厨余|有机',
].join('|'), 'i');
const PACKAGING = new RegExp([
  'gelb|wertstoff|kunststoff|leicht(stoff|fraktion)|plast|yellow|commingled|\\b(pmd|pmc|pbd|lvp|dsd)\\b',
  'emball|envase|embalag|multimaterial|amarill|amarel|\\bjaune\\b|\\btri\\b(?!-)|selecti[fv]|szelekt',
  'muovi|drikkekarton|tworzyw|separovan|pakuo',
  'пластик|塑料',
].join('|'), 'i');
const PAPER = /papi?er|papel|papir|papper|pappier|papp\b|\bpap\b|pappkart|pappog|wellpapp|popier|paper|karton|cart[ao]n|cardboard|\bcard\b|\bcarta\b|\bppk\b|\bblaue? ?(tonne|$)|бумаг|картон|纸/i;
// allgemeine Wörter: „Paper recycling“ und „Pappersförpackningar“ sind trotzdem Papier
const RECYCLING = /recycl|recicl|ricicl|recyk|packag|verpackung|imballag|forpack|pakkaus|упаков|可回收/i;
export const detectBinKind = (name: string): BinKind => {
  const n = name.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ø', 'o').replaceAll('_', ' ');
  return RESIDUAL.test(n) ? 'residual' : ORGANIC.test(n) ? 'organic' : PACKAGING.test(n) ? 'packaging' : PAPER.test(n) ? 'paper' : RECYCLING.test(n) ? 'packaging' : 'residual';
};

let chosen: Record<string, BinKind> = {};
export const setBinKinds = (kinds: Record<string, BinKind>) => { chosen = kinds; };
export const binKind = (n: string): BinKind => (Object.hasOwn(chosen, n) ? chosen[n] : detectBinKind(n));
/** Name der Tonne ohne den Zusatz in Klammern, so wie er im Haus steht */
export const binName = (summary: unknown) => String(summary).replace(/ \(.*\)/, '');
