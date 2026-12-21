/* Versioned local evaluation records. Never rewrite earlier chapter archives or legacy grades. */
(function (g) {
  'use strict';
  const C = g.DaoanAssessmentCore, prefix = 'daoan.assessment.v1:';
  const key = scope => prefix + [C.schema.version, scope.courseId, scope.classId, scope.studentId, scope.chapterId, scope.submissionId].map(encodeURIComponent).join(':');
  const read = scope => {
    try { return JSON.parse(localStorage.getItem(key(scope))) || null; }
    catch (_) { return null; }
  };
  const actor = () => {
    if (g.DaoanReview?.active || g.__DAOAN_AUTH__?.mode === 'teacher_preview') return { role: null };
    const teacher = g.__DAOAN_TEACHER_SESSION__;
    if (teacher) return { role: teacher.role === 'teacher' ? 'teacher' : teacher.role === 'mentor' ? 'industry' : null, account: teacher.account };
    const s = g.__DAOAN_AUTH__?.studentSession;
    return { role: s ? 'self' : null, account: s?.account, studentId: g.DAOAN_DATA?.student.accountId, classId: s?.classId || 'c1' };
  };
  function write(scope, record) {
    localStorage.setItem(key(scope), JSON.stringify(record));
    g.dispatchEvent(new Event('daoan:assessment'));
    return record;
  }
  function create(scope) {
    if (!actor().role) throw Error('演示或只读账号不能建立正式评价');
    if (actor().role === 'self') assertOwner(scope);
    return read(scope) || write(scope, { ...scope, version: C.schema.version, createdAt: new Date().toISOString(), reviews: {}, history: [] });
  }
  function assertOwner(scope) {
    const a = actor();
    if (a.role !== 'self' || scope.classId !== a.classId || ![a.studentId, a.account, 'stu_' + a.account].includes(scope.studentId)) throw Error('只能提交本人自评');
  }
  function save(scope, role, review) {
    const a = actor();
    if (role === 'ai' ? !['teacher','industry'].includes(a.role) : a.role !== role) throw Error('不能修改其他评价主体的记录');
    if (role === 'self') assertOwner(scope);
    C.validateReview(scope.chapterId, role, review);
    // Re-read at commit time to preserve the other seats' latest records.
    const record = read(scope);
    if (!record) throw Error('请先显式启用本版量表');
    const previous = record.reviews[role];
    if (previous?.status === 'submitted' && role === 'self') throw Error('自评已锁定，不可修改');
    if (previous) record.history.push({ role, ...previous });
    record.reviews[role] = { ...review, account: role === 'ai' ? 'deepseek' : a.account, at: new Date().toISOString() };
    return write(scope, record);
  }
  function all() {
    const result = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k.startsWith(prefix)) continue;
      try { const r = JSON.parse(localStorage.getItem(k)); if (r.version === C.schema.version) result.push(r); } catch (_) {}
    }
    return result;
  }
  function plain(value, depth = 0) {
    if (depth > 9) return '[深层记录省略]';
    if (value instanceof Blob) return '[原附件需人工阅读，未发送正文]';
    if (typeof value === 'string') return /^(data:|blob:)/.test(value) ? '[图像内容未读取]' : value.slice(0, 12000);
    if (Array.isArray(value)) return value.slice(0, 100).map(v => plain(v, depth + 1));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => !['image','src','url','materialSnapshot'].includes(k)).map(([k,v]) => [k, plain(v, depth + 1)]));
    return value;
  }
  async function submissions(context) {
    const courseId = g.DAOAN_DATA.course.id;
    const rows = await g.DaoanSubmissions.list();
    const roster = context.roster || [];
    const accepts = (studentId, studentName) => context.mode === 'student'
      ? [context.studentId, context.account, 'stu_' + context.account].includes(studentId)
      : roster.some(s => ['stu_' + s.no, s.no].includes(studentId) || s.name === studentName);
    const normalized = rows.filter(r => r.courseId === courseId && r.classId === context.classId && accepts(r.studentId, r.studentName)).map(r => ({
      courseId, classId: r.classId, studentId: r.studentId, studentName: r.studentName || r.studentId, chapterId: r.chapterId,
      submissionId: r.id, submittedAt: r.submittedAt, process: r.process || {}, files: r.files || []
    }));
    // Chapters one, three and five keep their immutable snapshots in existing account stores.
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      const match = /^(daoan\.(?:guanlan\.platform\.v3|zhixing\.platform\.v1|jianwang\.platform\.v5)):([^:]+)$/.exec(k);
      if (!match) continue;
      const account = decodeURIComponent(match[2]);
      if (/preview|demo|review|trial/i.test(account)) continue;
      const member = roster.find(s => s.no === account);
      if (context.mode === 'student' ? account !== context.account : !member) continue;
      try {
        const saved = JSON.parse(localStorage.getItem(k));
        const chapterId = match[1].includes('guanlan') ? 1 : match[1].includes('zhixing') ? 3 : 5;
        const stamp = chapterId === 1 ? saved.done : saved.submission?.ts || saved.submission?.at;
        if (!stamp) continue;
        // New snapshots declare identity; unknown historical accounts require current roster matching.
        if (saved.owner?.classId && saved.owner.classId !== context.classId) continue;
        const studentId = context.mode === 'student' ? context.studentId : 'stu_' + account;
        normalized.push({ courseId, classId: context.classId, studentId, studentName: member?.name || context.studentName || account,
          chapterId, submissionId: k + ':' + stamp, submittedAt: new Date(stamp).toISOString(), process: saved,
          files: chapterId === 3 ? saved.files || [] : chapterId === 1 && saved.file ? [saved.file] : [] });
      } catch (_) {}
    }
    return normalized.sort((a,b) => b.submittedAt.localeCompare(a.submittedAt));
  }
  g.DaoanAssessmentStore = { key, read, actor, create, save, all, plain, submissions };
})(window);
