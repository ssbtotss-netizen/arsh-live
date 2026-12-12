// مصدر تجريبي محلي فقط لاختبار خيار «مصدر WebSocket» دون اتصال حقيقي: node server/mock-source.mjs ثم اتصل بـ ws://localhost:4700
import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 4700 });
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ event: 'roomUser', data: { nickname: 'بطوط لايف' } }));
  let k = 0;
  const send = () => {
    k++;
    // كومبو ورد: 3 تحديثات تراكمية لنفس السلسلة + تكرار آخر تحديث
    ws.send(JSON.stringify({ event: 'gift', data: { msgId: `m${k}`, giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: k, repeatEnd: k === 3, giftType: 1, groupId: 'g1', userId: 'u77', uniqueId: 'noura', nickname: 'نوره من المصدر' } }));
    if (k === 3) ws.send(JSON.stringify({ event: 'gift', data: { msgId: 'm3', giftId: '5655', giftName: 'Rose', diamondCount: 1, repeatCount: 3, repeatEnd: true, giftType: 1, groupId: 'g1', userId: 'u77', uniqueId: 'noura', nickname: 'نوره من المصدر' } }));
    if (k < 3) setTimeout(send, 300);
  };
  setTimeout(send, 500);
});
