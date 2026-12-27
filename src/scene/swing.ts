/* Die Schaukel im Garten: Gestell, Seile und Brett */
import { GY } from './constants';
import { line, r } from './draw';
import { playground } from '../data/family';
import { SWING, seatPos } from './moves';
import { WX } from './weather';

export function drawSwing() {
  if (!playground()) return;
  const { x, y } = SWING, snow = WX.snow > 0;
  // ausgetretene Mulde unter dem Brett
  r(x - 20, GY, 40, 2, snow ? '#c3d3f0' : '#9a7450');
  for (const s of [-1, 1]) {
    line(x + s * 3, y - 4, x + s * 34, GY, '#5a2c30', 7);
    line(x + s * 3, y - 4, x + s * 34, GY, '#d8485a', 5);
    line(x + s * 2, y - 4, x + s * 33, GY, '#f07a84', 1);
  }
  r(x - 22, GY - 34, 45, 4, '#5a2c30'); r(x - 21, GY - 33, 43, 2, '#ffd24a');
  r(x - 9, y - 9, 19, 9, '#5a2c30'); r(x - 8, y - 8, 17, 7, '#ffd24a'); r(x - 8, y - 8, 17, 2, '#ffe88a');
  if (snow) r(x - 9, y - 12, 19, 3, '#ffffff');
  const [sx, sy] = seatPos();
  line(x, y, sx, sy, '#3a3448', 2);
  r(sx - 9, sy, 19, 4, '#3a2430'); r(sx - 8, sy, 17, 2, '#5ab4ff');
}
