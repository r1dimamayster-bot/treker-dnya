// Execute in a disposable, signed-out browser context. No network calls.
async () => {
  const assert = (test, message) => { if (!test) throw Error(message); };
  const snapshot = updatedAt => ({updatedAt, current:'a', accounts:{
    a:{profile:{name:'Sample'}, data:{tasks:[], notes:[], log:{}, game:{}}}
  }});
  let row = null, writes = 0, fail = false, concurrent = false;
  supaUser = {id:'test'};
  supa = {from() {
    let payload, expected;
    return {
      select() { return this; },
      insert(data) { assert(!row, 'unexpected insert'); payload=data; return this; },
      update(data) { payload=data; return this; },
      eq(key, value) { if (key === 'updated_at') expected=value; return this; },
      async maybeSingle() {
        if (fail) return {error:Error('offline')};
        if (payload) {
          if (concurrent) row = {updated_at:'2027-05-05T12:10:00Z',data:snapshot(88)};
          if (row && expected !== row.updated_at) return {data:null};
          row=payload;
          writes++;
        }
        return {data:structuredClone(row)};
      }
    };
  }};
  const local = () => JSON.parse(localStorage.getItem(LS_KEY));
  const saveLocal = n => localStorage.setItem(LS_KEY,JSON.stringify(snapshot(n)));
  saveLocal(10);
  await cloudPull();
  assert(row?.data.updatedAt===10 && writes===1, 'first sync');
  await cloudPull();
  assert(writes===1, 'redundant upload');
  row = {updated_at:'2027-05-05T12:00:00Z',data:snapshot(5)};
  await cloudPull();
  assert(local().updatedAt===5 && writes===1, 'clock skew');
  saveLocal(20);
  fail=true;
  await cloudPull();
  assert(_cloudDown && row.data.updatedAt===5, 'offline');
  fail=false;
  await cloudPull();
  assert(row.data.updatedAt===20 && writes===2, 'retry');
  saveLocal(30);
  concurrent=true;
  await cloudPull();
  assert(row.data.updatedAt===88 && writes===2, 'conditional update');
  concurrent=false;
  await cloudPull();
  assert(syncConflict && local().updatedAt===30 && writes===2, 'conflict');
  const previous = syncConflict;
  saveLocal(31);
  await cloudPull({...previous,source:'remote'});
  assert(syncConflict && local().updatedAt===31 && writes===2, 'stale local choice');
  await cloudPull({...syncConflict,source:'remote'});
  assert(!syncConflict && local().updatedAt===88, 'resolution');
  localStorage.removeItem(syncKey);
  const different = snapshot(88);
  different.accounts.a.profile.name = 'Other';
  localStorage.setItem(LS_KEY, JSON.stringify(different));
  await cloudPull();
  assert(syncConflict && local().accounts.a.profile.name==='Other', 'equal timestamps');
  await cloudPull({...syncConflict,source:'local'});
  assert(!syncConflict && row.data.accounts.a.profile.name==='Other' && writes===3, 'keep local');
  supaUser = {id:'different'};
  saveLocal(90);
  await cloudPull();
  assert(_cloudDown && writes===3, 'owner changed');
  supaUser = null;
  return true;
}
