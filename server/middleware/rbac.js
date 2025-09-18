export function requireApprovedInstitute(req, res, next) {
  const user = req.user;
  if (!user || user.role !== 'INSTITUTE') return res.status(403).json({ error: 'Forbidden' });
  if (!user.institute_id || user.institute_approved !== true) {
    return res.status(403).json({ error: 'Institute not approved' });
  }
  next();
}

export function getCurrentContext(req) {
  const u = req.user || {};
  return {
    userId: u.sub,
    role: u.role,
    instituteId: u.institute_id || null,
    studentId: u.student_id || null
  };
}


