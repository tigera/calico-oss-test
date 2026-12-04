// Run with: node --test .github/workflows/scripts/ai_code_review.test.js
const test = require('node:test');
const assert = require('node:assert');
const r = require('./ai_code_review.js');

const PATCH = [
  '@@ -10,4 +10,5 @@ func a() {',
  ' ctx := 1',
  '-old()',
  '+new()',
  '+extra()',
  ' end()',
  '\\ No newline at end of file',
  '@@ -40,2 +41,2 @@',
  ' x',
  '+y',
].join('\n');

test('commentableLines covers added and context lines on the new side', () => {
  const lines = r.commentableLines(PATCH);
  assert.deepStrictEqual([...lines].sort((a, b) => a - b), [10, 11, 12, 13, 41, 42]);
  assert.strictEqual(r.commentableLines(undefined).size, 0);
});

test('fingerprint ignores case and punctuation in the title', () => {
  assert.strictEqual(r.fingerprint('a.go', 'Nil pointer!'), r.fingerprint('a.go', 'nil  pointer'));
  assert.notStrictEqual(r.fingerprint('a.go', 'x'), r.fingerprint('b.go', 'x'));
});

test('rounds advance on a new commit only', () => {
  assert.strictEqual(r.nextRound(null, 'aaa'), 1);
  assert.strictEqual(r.nextRound({ round: 2, sha: 'aaa' }, 'aaa'), 2);
  assert.strictEqual(r.nextRound({ round: 2, sha: 'aaa' }, 'bbb'), 3);
  assert.strictEqual(r.nextRound({ round: 0, sha: null }, 'aaa'), 1);
  const body = 'x\n<!-- ai-review:state {"round":2,"sha":"aaa"} -->';
  assert.deepStrictEqual(r.parseState(body), { round: 2, sha: 'aaa' });
  assert.strictEqual(r.parseState('no state'), null);
});

test('protected paths match directories and file names', () => {
  const p = ['.github/', 'CLAUDE.md'];
  assert.ok(r.isProtected('.github/workflows/x.yml', p));
  assert.ok(r.isProtected('felix/CLAUDE.md', p));
  assert.ok(!r.isProtected('felix/main.go', p));
});

test('cleanResult drops malformed entries and defaults to high risk', () => {
  const c = r.cleanResult({
    risk: { level: 'tiny' },
    findings: [
      { path: 'a.go', line: 11, severity: 'high', title: 't', body: 'b' },
      { path: 'a.go', line: '11', title: 't', body: 'b' },
      { path: 'a.go', line: 12, title: 't2', body: 'b', severity: 'weird' },
    ],
    threads: [{ id: 'T1', action: 'resolve' }, { id: 'T2', action: 'delete' }],
    reviewer: { login: '@someone' },
  });
  assert.strictEqual(c.risk.level, 'high');
  assert.strictEqual(c.findings.length, 2);
  assert.strictEqual(c.findings[1].severity, 'low');
  assert.deepStrictEqual(c.threads.map((t) => t.id), ['T1']);
  assert.strictEqual(c.reviewer.login, 'someone');
  assert.strictEqual(r.cleanResult('garbage').findings.length, 0);
});

test('planFindings sorts, anchors, dedups and caps', () => {
  const commentable = new Map([['a.go', r.commentableLines(PATCH)]]);
  const f = (line, severity, title, file = 'a.go') => ({ path: file, line, severity, title, body: 'b', start_line: null });
  const known = new Set([r.fingerprint('a.go', 'old one')]);
  const plan = r.planFindings(
    [f(11, 'low', 'l'), f(12, 'critical', 'c'), f(99, 'high', 'bad line'), f(11, 'high', 'old one'), f(13, 'medium', 'm'), f(1, 'high', 'x', 'other.go'), f(12, 'critical', 'C')],
    commentable, known, 2,
  );
  assert.deepStrictEqual(plan.post.map((x) => x.title), ['c', 'm']);
  assert.deepStrictEqual(plan.overflow.map((x) => x.title), ['l']);
  assert.deepStrictEqual(plan.unanchored.map((x) => x.title).sort(), ['bad line', 'x']);
  assert.deepStrictEqual(plan.repeated.map((x) => x.title), ['old one']);
});

test('decide approves only a clean, low-risk, unprotected PR', () => {
  const base = { status: 'ok', risk: { level: 'low' }, openThreads: 0, unanchored: 0, protectedFiles: [] };
  assert.strictEqual(r.decide(base).verdict, 'approve');
  assert.strictEqual(r.decide({ ...base, risk: { level: 'medium' } }).verdict, 'human');
  assert.strictEqual(r.decide({ ...base, openThreads: 1 }).verdict, 'human');
  assert.strictEqual(r.decide({ ...base, protectedFiles: ['.github/x.yml'] }).verdict, 'human');
  assert.strictEqual(r.decide({ ...base, status: 'limit' }).verdict, 'human');
  assert.strictEqual(r.decide({ ...base, status: 'error' }).verdict, 'human');
});

test('isBotThread needs our marker from the Actions bot', () => {
  const marker = '<!-- ai-review:finding f=0123456789ab -->';
  assert.ok(r.isBotThread({ comments: [{ author: 'github-actions', body: `x\n${marker}` }] }));
  assert.ok(!r.isBotThread({ comments: [{ author: 'someone', body: `x\n${marker}` }] }));
  assert.ok(!r.isBotThread({ comments: [{ author: 'github-actions', body: 'x' }] }));
});
