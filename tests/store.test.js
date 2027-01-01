/* node tests/store.test.js : the data layer against a stand-in server (no network). */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
var SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'store.js'), 'utf8');

function server() {
  var db = { family_members: [{ name: 'Alex', role: 'parent' }, { name: 'Sam', role: 'parent' }], fp_lists: [], fp_tasks: [], fp_messages: [], fp_shopping: [], gen_notes: [] };
  var s = { db: db, down: false, expired: false, fail: null, uid: 'u1', log: [], hold: null, n: 0 };
  function res(status, body) {
    var t = body === undefined ? '' : JSON.stringify(body);
    return { ok: status < 300, status: status, text: function () { return Promise.resolve(t); }, json: function () { return Promise.resolve(body); } };
  }
  function handle(url, o) {
    var u = new URL(url), m = o.method || 'GET', body = o.body ? JSON.parse(o.body) : null;
    if (u.pathname.indexOf('/auth/') === 0) {
      if (s.expired && u.search.indexOf('refresh_token') > 0) return res(400, {});
      return res(200, { access_token: 'a', refresh_token: 'r', user: { id: s.uid, email: s.uid + '@example.test' } });
    }
    var table = u.pathname.split('/').pop(), rows = db[table];
    if (s.expired) return res(401, {});
    if (s.fail && s.fail(m, table)) return res(500, {});
    s.log.push(m + ' ' + table);
    if (m === 'GET') {
      var out = rows.slice();
      u.searchParams.forEach(function (v, k) { if (v.indexOf('eq.') === 0) out = out.filter(function (r) { return String(r[k]) === v.slice(3); }); });
      var off = +u.searchParams.get('offset') || 0, lim = Math.min(+u.searchParams.get('limit') || 1000, 1000);
      return res(200, out.slice(off, off + lim));
    }
    var id = (u.searchParams.get('id') || '').slice(3);
    if (m === 'DELETE') { db[table] = rows.filter(function (r) { return r.id !== id; }); return res(204); }
    if (m === 'PATCH') { var hit = rows.filter(function (r) { var ok = true; u.searchParams.forEach(function (v, k) { if (String(r[k]) !== v.slice(3)) ok = false; }); return ok; }); hit.forEach(function (r) { Object.assign(r, body); }); return res(200, hit); }
    var list = [].concat(body), added = [];
    var ignore = String(o.headers.Prefer || '').indexOf('ignore-duplicates') >= 0;
    for (var i = 0; i < list.length; i++) {
      var r = Object.assign({ id: 'srv-' + (++s.n), created_at: new Date().toISOString() }, list[i]);
      if (rows.some(function (x) { return x.id === r.id; })) {
        if (ignore) continue;
        return res(409, { code: '23505', message: 'duplicate key value violates unique constraint "' + table + '_pkey"' });
      }
      if (r.list_id && !db.fp_lists.some(function (l) { return l.id === r.list_id; })) return res(409, { code: '23503', message: 'violates foreign key constraint "fp_tasks_list_id_fkey"' });
      if (r.task_id && !db.fp_tasks.some(function (t) { return t.id === r.task_id; })) return res(409, { code: '23503', message: 'violates foreign key constraint' });
      rows.push(r); added.push(r);
    }
    return res(201, added);
  }
  s.fetch = function (url, o) {
    if (s.down) return Promise.reject(new Error('offline'));
    var answer = handle(url, o || {});
    if (s.hold && (o.method || 'GET') === 'GET' && url.indexOf('/rest/') > 0) return s.hold.then(function () { return answer; });
    return Promise.resolve(answer);
  };
  return s;
}

/* one "page load" over a given localStorage */
function load(srv, mem) {
  var timers = [];
  var window = { localStorage: { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } },
    location: { search: '' }, crypto: require('crypto').webcrypto };
  var ctx = { window: window, fetch: srv.fetch, setInterval: function (f) { timers.push(f); return timers.length; }, clearInterval: function () {}, console: console };
  window.FP_CONFIG = { url: 'https://stub.test', key: 'k', version: 't', build: 't' };
  vm.runInNewContext(SRC, ctx);
  var S = window.FP.store; S.timers = timers;
  return S;
}
var tick = function () { return new Promise(function (r) { setTimeout(r, 20); }); };

var tests = {
  'an expired sign-in keeps unsent edits, for the same user only': async function () {
    var srv = server(), mem = {}, S = load(srv, mem);
    await S.init(); await S.signIn('x', 'y'); S.setMe('Alex');
    srv.down = true; await S.addTask({ title: 'offline one' }); await tick();
    srv.down = false; srv.expired = true;
    S = load(srv, mem); await S.init(); await tick();
    assert.strictEqual(S.mode(), 'device');
    srv.expired = false; srv.uid = 'u2'; await S.signIn('x', 'y'); await tick();
    assert.strictEqual(srv.db.fp_tasks.length, 0, 'not sent under another user');
    await S.signOut(); srv.uid = 'u1'; await S.signIn('x', 'y'); await tick();
    assert.deepStrictEqual(srv.db.fp_tasks.map(function (t) { return t.title; }), ['offline one']);
  },
  'sign out while offline keeps unsent edits': async function () {
    var srv = server(), mem = {}, S = load(srv, mem);
    await S.init(); await S.signIn('x', 'y'); S.setMe('Alex');
    srv.down = true; await S.addItem('Milk'); await tick(); await S.signOut();
    srv.down = false; await S.signIn('x', 'y'); await tick();
    assert.strictEqual(srv.db.fp_shopping.length, 1);
  },
  'a failed move of device data can be retried without doubles': async function () {
    var srv = server(), mem = {}, S = load(srv, mem);
    await S.init(); S.setMe('Alex');
    var t = await S.addTask({ title: 'one' }); await S.addMessage(t.id, 'hello'); await S.addItem('Bread');
    srv.fail = function (m, table) { return m === 'POST' && table === 'fp_messages'; };
    await S.signIn('x', 'y'); await tick();
    assert.strictEqual(srv.db.fp_tasks.length, 1);
    srv.fail = null; S = load(srv, mem); await S.init(); await tick();
    assert.deepStrictEqual([srv.db.fp_tasks.length, srv.db.fp_messages.length, srv.db.fp_shopping.length], [1, 1, 1]);
    assert.strictEqual(srv.db.fp_messages[0].task_id, srv.db.fp_tasks[0].id);
    assert.strictEqual(srv.db.fp_lists.length, 0, 'empty starter lists are not re-created');
    assert.ok(!('fp.device' in mem));
  },
  'more than 1000 tasks all load': async function () {
    var srv = server();
    for (var i = 0; i < 2300; i++) srv.db.fp_tasks.push({ id: 't' + i, title: 'n' + i, owner: 'Alex', status: 'open', sort_key: i });
    var S = load(srv, {}); await S.init(); await S.signIn('x', 'y');
    assert.strictEqual(S.tasks().length, 2300);
  },
  'an offline task whose list was deleted is kept': async function () {
    var srv = server(), S = load(srv, {});
    srv.db.fp_lists.push({ id: 'L1', name: 'Work' });
    await S.init(); await S.signIn('x', 'y'); S.setMe('Alex');
    srv.down = true; await S.addTask({ title: 'keep me', listId: 'L1' }); await tick();
    srv.db.fp_lists = []; srv.down = false;
    await S.addItem('x'); await tick();
    assert.deepStrictEqual(srv.db.fp_tasks.map(function (t) { return [t.title, t.list_id]; }), [['keep me', null]]);
  },
  'a slow refresh does not undo a newer change': async function () {
    var srv = server(), S = load(srv, {});
    srv.db.fp_tasks.push({ id: 't1', title: 'old', owner: 'Alex', status: 'open', sort_key: 1 });
    await S.init(); await S.signIn('x', 'y'); S.setMe('Alex');
    var free; srv.hold = new Promise(function (r) { free = r; });
    S.timers[0](); await tick();      /* the 20 s poll, answers held back */
    await S.updateTask('t1', { title: 'new' });
    srv.hold = null; free(); await tick();
    assert.strictEqual(S.task('t1').title, 'new');
  },
  'a note marked done offline stays done': async function () {
    var srv = server(), S = load(srv, {});
    await S.init(); await S.signIn('x', 'y');
    var n = await S.addNote('idea', 'Lists', 'Lists');
    srv.down = true; await S.setNoteStatus(n.id, 'done'); srv.down = false;
    await S.loadNotes();
    assert.strictEqual(S.notes()[0].status, 'done');
    assert.strictEqual(srv.db.gen_notes[0].status, 'done');
  }
};

(async function () {
  var failed = 0;
  for (var name in tests) {
    try { await tests[name](); console.log('ok   ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); }
  }
  console.log(failed ? failed + ' failed' : 'all passed');
  process.exit(failed ? 1 : 0);
})();
