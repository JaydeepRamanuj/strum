import { beforeEach, describe, expect, it, vi } from 'vitest';

const { writeClock } = vi.hoisted(() => ({ writeClock: vi.fn() }));
vi.mock('./clockApi', () => ({ writeClock }));

beforeEach(() => {
  vi.resetModules();
  writeClock.mockReset();
  vi.useFakeTimers({ now: 1_000_000 });
});

describe('server clock', () => {
  it('uses the device clock until it has been compared with the server', async () => {
    const { serverNow } = await import('./serverClock');
    expect(serverNow()).toBe(1_000_000);
  });

  it('corrects a device clock that is wrong, allowing for the time the answer took', async () => {
    const { serverNow, syncServerClock } = await import('./serverClock');
    // Server is 60 s ahead; it stamped the write half way through a 400 ms round trip.
    writeClock.mockImplementation(async () => {
      vi.setSystemTime(1_000_400);
      return { savedAtMs: 1_000_400, readMs: 1_060_200 };
    });
    await syncServerClock('u1');
    expect(serverNow()).toBe(1_060_400);
  });

  it('asks once, not on every call, and keeps going when it fails', async () => {
    const { serverNow, syncServerClock } = await import('./serverClock');
    writeClock.mockRejectedValueOnce(new Error('offline'));
    await syncServerClock('u1');
    expect(serverNow()).toBe(1_000_000);
    writeClock.mockResolvedValue({ savedAtMs: 1_000_000, readMs: 1_000_000 });
    await syncServerClock('u1');
    await syncServerClock('u1');
    expect(writeClock).toHaveBeenCalledTimes(2);
  });
});
