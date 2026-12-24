import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { describeError, referenceOf } from './api';

const failure = (init: { status?: number; body?: unknown; requestId?: string; traceId?: string }) => {
  const headers = new HttpHeaders(init.requestId ? { 'X-Request-Id': init.requestId } : {});
  const body = init.traceId ? { detail: 'Nope', traceId: init.traceId } : init.body;
  return new HttpErrorResponse({ status: init.status ?? 500, error: body, headers, url: '/api/tasks' });
};

describe('referenceOf', () => {
  it('takes the request id from the header', () => {
    expect(referenceOf(failure({ requestId: 'req-abc-123' }))).toBe('req-abc-123');
  });

  it('falls back to the problem document when the header is gone', () => {
    expect(referenceOf(failure({ traceId: '0HNPROBLEM' }))).toBe('0HNPROBLEM');
  });

  it('prefers the header when both are present', () => {
    expect(referenceOf(failure({ requestId: 'req-header', traceId: '0HNBODY' }))).toBe('req-header');
  });

  it('is null when the failure carries no id at all', () => {
    expect(referenceOf(failure({ body: { detail: 'Nope' } }))).toBeNull();
    expect(referenceOf(new Error('not an http failure'))).toBeNull();
  });
});

describe('describeError', () => {
  it('ends the sentence with the reference a person can quote', () => {
    const text = describeError(failure({ status: 409, body: { detail: 'That card moved' }, requestId: 'req-9f2c' }));
    expect(text).toBe('That card moved (409) · ref req-9f2c');
  });

  it('says nothing about a reference when there is none', () => {
    const text = describeError(failure({ status: 500, body: { detail: 'Boom' } }));
    expect(text).toBe('Boom (500)');
  });

  it('logs one line carrying the same id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    describeError(failure({ status: 500, body: { detail: 'Boom' }, requestId: 'req-9f2c' }));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('reference=req-9f2c');
    warn.mockRestore();
  });
});
