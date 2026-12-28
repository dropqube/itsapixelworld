/* Nachthimmel wie in 2D: echte Mondphase und Sternschnuppen (Vorlage src/scene/night.ts) */
/** 0 = Neumond, 0,25 = zunehmender Halbmond, 0,5 = Vollmond */
export function moonPhase(d: Date) { const j = +d / 864e5 + 2440587.5; return ((((j - 2451550.1) / 29.530588853) % 1) + 1) % 1; }
export class Meteors {
  now: { x: number; y: number; t: number } | null = null; private next = 8;
  update(time: number, clear: boolean) {
    if (this.now && time - this.now.t > 0.9) this.now = null; if (!clear || this.now || time < this.next) return;
    this.now = { x: 0.15 + Math.random() * 0.5, y: 0.04 + Math.random() * 0.16, t: time }; const d = new Date(), m = d.getMonth(), n = d.getDate();
    // Perseiden im August, Geminiden im Dezember
    this.next = time + ((m === 7 && n >= 9 && n <= 14) || (m === 11 && n >= 12 && n <= 15) ? 2 + Math.random() * 4 : 14 + Math.random() * 30);
  }
  /** Kopf in Bildpunkten, Länge des Schweifs, Helligkeit */
  at(time: number, W: number, H: number): number[] { const s = this.now; if (!s) return [0, 0, 0, 0]; const u = (time - s.t) / 0.9; return [Math.floor(s.x * W + u * 150), Math.floor(s.y * H + u * 55), 46, Math.max(0, 1 - u * u)]; }
}
