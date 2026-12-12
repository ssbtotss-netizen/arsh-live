import { Socket } from 'node:net';

/**
 * عميل RCON الرسمي في خوادم Minecraft Java (بروتوكول Source RCON):
 * [طول int32 LE][معرّف الطلب int32][النوع int32][النص ASCII/UTF-8][بايتان صفريان]
 * النوع 3 = تسجيل الدخول، 2 = أمر، 0 = استجابة.
 */
export class Rcon {
  private sock?: Socket;
  private buf = Buffer.alloc(0);
  private nextId = 1;
  private pending = new Map<number, { resolve: (s: string) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  connected = false;

  constructor(
    private host: string,
    private port: number,
    private password: string,
    private timeoutMs = 4000,
  ) {}

  static packet(id: number, type: number, body: string): Buffer {
    const b = Buffer.from(body, 'utf8');
    const out = Buffer.alloc(14 + b.length);
    out.writeInt32LE(10 + b.length, 0);
    out.writeInt32LE(id, 4);
    out.writeInt32LE(type, 8);
    b.copy(out, 12);
    return out;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const s = new Socket();
      this.sock = s;
      const fail = (e: Error) => {
        this.connected = false;
        reject(e);
      };
      s.setTimeout(this.timeoutMs, () => s.destroy(new Error('RCON connect timeout')));
      s.once('error', fail);
      s.on('data', (d) => this.onData(d));
      s.on('close', () => {
        this.connected = false;
        for (const p of this.pending.values()) {
          clearTimeout(p.timer);
          p.reject(new Error('RCON connection closed'));
        }
        this.pending.clear();
      });
      s.connect(this.port, this.host, async () => {
        s.setTimeout(0);
        s.off('error', fail);
        s.on('error', () => undefined);
        try {
          await this.send(3, this.password);
          this.connected = true;
          resolve();
        } catch (e) {
          s.destroy();
          reject(e);
        }
      });
    });
  }

  private onData(d: Buffer) {
    this.buf = Buffer.concat([this.buf, d]);
    while (this.buf.length >= 4) {
      const len = this.buf.readInt32LE(0);
      if (len < 10 || len > 4110 * 4) {
        this.sock?.destroy(new Error('RCON bad packet'));
        return;
      }
      if (this.buf.length < len + 4) return;
      const id = this.buf.readInt32LE(4);
      const body = this.buf.subarray(12, 4 + len - 2).toString('utf8');
      this.buf = this.buf.subarray(len + 4);
      if (id === -1) {
        // فشل تسجيل الدخول: الخادم يرد بالمعرّف -1
        for (const p of this.pending.values()) {
          clearTimeout(p.timer);
          p.reject(new Error('RCON authentication failed'));
        }
        this.pending.clear();
        continue;
      }
      const p = this.pending.get(id);
      if (p) {
        clearTimeout(p.timer);
        this.pending.delete(id);
        p.resolve(body);
      }
    }
  }

  private send(type: number, body: string): Promise<string> {
    if (!this.sock) return Promise.reject(new Error('RCON not connected'));
    if (Buffer.byteLength(body) > 1446) return Promise.reject(new Error('RCON command too long'));
    const id = this.nextId++ % 0x7fffffff || 1;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('RCON command timeout'));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.sock!.write(Rcon.packet(id, type, body));
    });
  }

  command(cmd: string): Promise<string> {
    if (!this.connected) return Promise.reject(new Error('RCON not authenticated'));
    return this.send(2, cmd);
  }

  close() {
    this.sock?.destroy();
    this.connected = false;
  }
}
