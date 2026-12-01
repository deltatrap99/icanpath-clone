/* One signed-in role at a time. A browser tab can hold a school or teacher session, a GE staff session or a student
   session, and switching between them requires signing out of the current one first. This is a demo guard that runs
   in the browser, a production system must enforce the same rule on the server. */
(() => {
  'use strict';
  const STUDENT_KEY = 'ip_role_student';
  const LABELS = { student: 'học sinh', school: 'nhà trường hoặc giáo viên', staff: 'nhân viên GE' };
  const demo = () => window.ICanDemo;
  const storage = () => { try { return window.sessionStorage; } catch { return null; } };
  const roleOfRoute = part => ({ join: 'student', test: 'student', r: 'student', learn: 'student', 'school-portal': 'school', staff: 'staff' })[part] || null;
  const isActive = role => {
    if (role === 'school') return !!window.ICanSchoolService?.session();
    if (role === 'staff') return !!demo()?.db?.me;
    if (role === 'student') return storage()?.getItem(STUDENT_KEY) === '1';
    return false;
  };
  const active = () => ['school', 'staff', 'student'].filter(isActive);
  // The first signed-in role that is not the one the visitor is trying to enter, or null when the way is clear.
  const conflict = wanted => (wanted ? active().find(role => role !== wanted) || null : null);
  const markStudent = () => { try { storage()?.setItem(STUDENT_KEY, '1'); } catch { /* the guard still works for the other roles */ } };
  function signOut(role) {
    if (role === 'school') window.ICanSchoolService?.logout();
    else if (role === 'staff') { const d = demo(); if (d?.db) { d.db.me = null; d.save(); } }
    else if (role === 'student') { try { storage()?.removeItem(STUDENT_KEY); } catch { /* ignore */ } }
  }
  window.ICanRoles = { roleOfRoute, isActive, active, conflict, markStudent, signOut, labels: LABELS };
})();
