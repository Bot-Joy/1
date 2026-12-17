/* Static prototype storage: actual files stay in this browser and origin. */
(function (global) {
  'use strict';
  const DB_NAME = 'daoan-coursework-v1';
  let connection;
  const reviewDrafts=new Map();
  const listeners = new Set();
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('daoan-coursework') : null;
  const changed = () => listeners.forEach(fn => fn());
  if (channel) channel.onmessage = changed;
  function open() {
    return connection ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('drafts', { keyPath: 'id' });
        req.result.createObjectStore('submissions', { keyPath: 'id' });
      };
      req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); connection = null; }; resolve(req.result); };
      req.onerror = () => { connection = null; reject(req.error); };
      req.onblocked = () => { connection = null; reject(new Error('请关闭旧版本页面后重试')); };
    });
  }
  async function transaction(storeName, mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let result;
      const req = action(tx.objectStore(storeName));
      req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => resolve(result);
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('浏览器存储失败'));
    });
  }
  const identity = (chapterId = 2) => {
    const auth = global.__DAOAN_AUTH__;
    const session = auth?.studentSession;
    return {
      courseId: global.DAOAN_DATA.course.id,
      classId: session?.classId || (session?.className?.includes('试跑') ? 'trial' : 'c1'),
      studentId: auth?.mode === 'teacher_preview' ? 'preview:' + auth.teacherSession.account : global.DAOAN_DATA.student.accountId,
      chapterId
    };
  };
  const draftId = (chapterId = 2) => Object.values(identity(chapterId)).join(':');
  async function submit(record) {
    if(global.DaoanReview?.active)throw new Error('演示检阅不提交学生成果');
    if (global.__DAOAN_AUTH__?.mode === 'teacher_preview') throw new Error('教师备课预览不能提交学生成果');
    const processOnly = [4,6].includes(record.chapterId) && record.submissionKind === 'chapter-process';
    if (!Array.isArray(record.files) || (!processOnly && !record.files.length) || !record.files.every(f => f.blob instanceof Blob)) throw new Error('请选择实际成果文件');
    await transaction('submissions', 'readwrite', store => store.add(record));
    if (channel) channel.postMessage('submitted');
    changed();
  }
  async function markViewed(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('submissions', 'readwrite');
      const store = tx.objectStore('submissions');
      const req = store.get(id);
      req.onsuccess = () => { if (req.result && !req.result.viewedAt) store.put({ ...req.result, viewedAt: new Date().toISOString() }); };
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }
  global.DaoanSubmissions = {
    identity, draftId, submit, markViewed,
    getDraft: (chapterId = 2) => global.DaoanReview?.active ? Promise.resolve(structuredClone(reviewDrafts.get(chapterId))) : transaction('drafts', 'readonly', s => s.get(draftId(chapterId))),
    putDraft: (data, chapterId = 2) => global.DaoanReview?.active ? Promise.resolve(reviewDrafts.set(chapterId,{id:draftId(chapterId),data:structuredClone(data)})) : transaction('drafts', 'readwrite', s => s.put({ id: draftId(chapterId), data })),
    list: () => global.DaoanReview?.active ? Promise.resolve([]) : transaction('submissions', 'readonly', s => s.getAll()),
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    size: n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB',
    escape: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  };
})(window);
