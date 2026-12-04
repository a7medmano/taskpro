import { SimulatedSocket, backoff, LiveMessage } from './live';

const msg: LiveMessage = { type: 'task.moved', taskId: 7, status: 'done', by: 'Tester', simulated: true };

describe('backoff', () => {
  it('doubles and caps at 15 seconds', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(backoff)).toEqual([1000, 2000, 4000, 8000, 15000, 15000, 15000]);
  });
});

describe('SimulatedSocket', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens, then delivers messages on its timer', () => {
    const got: string[] = [];
    const s = new SimulatedSocket(() => msg, [1000, 1000], 0);
    s.onopen = () => got.push('open');
    s.onmessage = e => got.push(JSON.parse(e.data).taskId);
    vi.advanceTimersByTime(600); expect(s.readyState).toBe(1);
    vi.advanceTimersByTime(2100);
    expect(got).toEqual(['open', 7, 7]);
    s.close();
  });
  it('can drop the connection so the client has to reconnect', () => {
    let closed = 0;
    const s = new SimulatedSocket(() => msg, [500, 500], 1);
    s.onclose = () => closed++;
    vi.advanceTimersByTime(2000);
    expect(closed).toBe(1); expect(s.readyState).toBe(3);
  });
  it('stops sending after close()', () => {
    let n = 0;
    const s = new SimulatedSocket(() => msg, [500, 500], 0);
    s.onmessage = () => n++;
    vi.advanceTimersByTime(1200); s.close(); const before = n;
    vi.advanceTimersByTime(5000);
    expect(n).toBe(before);
  });
});
