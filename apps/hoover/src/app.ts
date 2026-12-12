/** نقطة دخول اللعبة: /play (اللعب والتحكم) · /s/<مفتاح> (رابط البث) · غير ذلك: الوضع المحلي/التجريبي (#play · #screen · #control) */
import { legacyMain } from './pages/legacy';
import { playMain } from './pages/play';
import { streamMain } from './pages/stream';

const p = location.pathname;
const stream = /^\/s\/([A-Za-z0-9_-]{20,64})$/.exec(p);
if (p === '/play') void playMain();
else if (stream) streamMain(stream[1]);
else legacyMain();
