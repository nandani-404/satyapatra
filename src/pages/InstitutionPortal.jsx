import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const InstitutionPortal = ({ user, userData }) => {
  const navigate = useNavigate();
  const { signOut, signUp } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // State management
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalDocuments: 0,
    verifiedDocuments: 0,
    pendingVerifications: 0
  });

  const [institutionData, setInstitutionData] = useState(null);
  const [students, setStudents] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [verifications, setVerifications] = useState([]);

  // Student management
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: '',
    rollNumber: '',
    course: '',
    semester: '',
    enrollmentYear: new Date().getFullYear(),
    email: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fas fa-chart-pie' },
    { id: 'students', label: 'Student Management', icon: 'fas fa-users' },
    { id: 'documents', label: 'Documents', icon: 'fas fa-file-alt' },
    { id: 'verifications', label: 'Verifications', icon: 'fas fa-check-circle' },
    { id: 'settings', label: 'Settings', icon: 'fas fa-cog' }
  ];

  // Load institution data and related information
  useEffect(() => {
    let mounted = true;

    async function loadInstitutionData() {
      if (!user?.uid) return;

      try {
        setLoading(true);
        setError('');

        // Get institution data from Supabase
        const { data: institutionInfo, error: institutionError } = await supabase
          .from('institutes')
          .select('*')
          .eq('owner_user_id', user.uid)
          .single();

        if (institutionError && institutionError.code !== 'PGRST116') {
          throw institutionError;
        }

        if (!institutionInfo && mounted) {
          // Create institution record if it doesn't exist
          const newInstitution = {
            owner_user_id: user.uid,
            name: userData?.instituteData?.instituteName || user.displayName || 'Institution',
            code: userData?.instituteData?.instituteCode || 'INST001',
            contact_email: user.email,
            address: JSON.stringify({
              street: userData?.instituteData?.address || '',
              city: userData?.instituteData?.city || '',
              state: userData?.instituteData?.state || '',
              pincode: userData?.instituteData?.pincode || ''
            }),
            contact_phone: userData?.instituteData?.phone || '',
            approved_by_admin: false
          };

          const { data: createdInstitution, error: createError } = await supabase
            .from('institutes')
            .insert(newInstitution)
            .select()
            .single();

          if (createError) throw createError;
          if (mounted) setInstitutionData(createdInstitution);
        } else if (mounted) {
          setInstitutionData(institutionInfo);
        }

        // Load students for this institution
        if (institutionInfo?.id) {
          await loadStudents(institutionInfo.id);
          await loadDocuments(institutionInfo.id);
          await loadVerifications(institutionInfo.id);
        }

      } catch (e) {
        if (mounted) setError(e?.message || 'Failed to load institution data');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadInstitutionData();
    return () => { mounted = false; };
  }, [user?.uid, userData]);

  // Load students
  const loadStudents = async (instituteId) => {
    try {
      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .eq('institute_id', instituteId)
        .order('created_at', { ascending: false });

      if (studentsError) throw studentsError;

      setStudents(studentsData || []);
      setStats(prev => ({ ...prev, totalStudents: studentsData?.length || 0 }));
    } catch (e) {
      console.error('Failed to load students:', e);
    }
  };

  // Load documents
  const loadDocuments = async (instituteId) => {
    try {
      const { data: documentsData, error: documentsError } = await supabase
        .from('student_documents')
        .select(`
          *,
          student:students(full_name, student_identifier),
          file:file_metadata(original_name, file_size, mime_type)
        `)
        .in('student_id', students.map(s => s.id))
        .order('created_at', { ascending: false });

      if (documentsError) throw documentsError;

      setDocuments(documentsData || []);
      setStats(prev => ({
        ...prev,
        totalDocuments: documentsData?.length || 0,
        verifiedDocuments: documentsData?.filter(d => d.verification_status === 'VERIFIED').length || 0,
        pendingVerifications: documentsData?.filter(d => d.verification_status === 'PENDING').length || 0
      }));
    } catch (e) {
      console.error('Failed to load documents:', e);
    }
  };

  // Load verifications
  const loadVerifications = async (instituteId) => {
    try {
      const { data: verificationsData, error: verificationsError } = await supabase
        .from('verification_requests')
        .select(`
          *,
          student:students(full_name, student_identifier),
          document:student_documents(document_type)
        `)
        .in('student_id', students.map(s => s.id))
        .order('created_at', { ascending: false });

      if (verificationsError) throw verificationsError;
      setVerifications(verificationsData || []);
    } catch (e) {
      console.error('Failed to load verifications:', e);
    }
  };

  // Generate student credentials
  const generateStudentCredentials = (rollNumber, institutionCode) => {
    const email = `${rollNumber.toLowerCase()}@${institutionCode.toLowerCase()}.edu`;
    const password = `${rollNumber}@${new Date().getFullYear()}`;
    return { email, password };
  };

  // Add new student
  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!institutionData?.id) {
      setError('Institution data not loaded');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Generate credentials
      const { email, password } = generateStudentCredentials(
        newStudent.rollNumber,
        institutionData.code
      );

      // Create student record in Supabase
      const { data: studentData, error: studentError } = await supabase
        .from('students')
        .insert({
          institute_id: institutionData.id,
          student_identifier: newStudent.rollNumber,
          full_name: newStudent.fullName,
          email: email,
          password_hash: password, // In production, this should be properly hashed
          status: 'ACTIVE'
        })
        .select()
        .single();

      if (studentError) throw studentError;

      // Update students list
      setStudents(prev => [studentData, ...prev]);
      setStats(prev => ({ ...prev, totalStudents: prev.totalStudents + 1 }));

      // Reset form
      setNewStudent({
        fullName: '',
        rollNumber: '',
        course: '',
        semester: '',
        enrollmentYear: new Date().getFullYear(),
        email: ''
      });
      setShowAddStudent(false);

      alert(`Student created successfully!\nEmail: ${email}\nPassword: ${password}\n\nPlease share these credentials with the student.`);

    } catch (e) {
      setError(e?.message || 'Failed to create student');
    } finally {
      setLoading(false);
    }
  };

  // Filter students based on search
  const filteredStudents = students.filter(student =>
    student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.student_identifier?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // View student details
  const viewStudentDetails = async (student) => {
    setSelectedStudent(student);
    setShowStudentDetails(true);

    // Load student's documents
    try {
      const { data: studentDocs, error } = await supabase
        .from('student_documents')
        .select(`
          *,
          file:file_metadata(original_name, file_size, mime_type, storage_path)
        `)
        .eq('student_id', student.id);

      if (!error) {
        setSelectedStudent(prev => ({ ...prev, documents: studentDocs || [] }));
      }
    } catch (e) {
      console.error('Failed to load student documents:', e);
    }
  };

  const renderDashboard = () => (
    <div className="dashboard-content">
      <div className="stats-grid">
        <div className="stat-card card animate-fadeInUp">
          <div className="stat-icon">
            <i className="fas fa-users"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalStudents.toLocaleString()}</h3>
            <p className="stat-label">Total Students</p>
            <span className="stat-change positive">+{students.filter(s => {
              const created = new Date(s.created_at);
              const lastMonth = new Date();
              lastMonth.setMonth(lastMonth.getMonth() - 1);
              return created > lastMonth;
            }).length} this month</span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <div className="stat-icon">
            <i className="fas fa-file-alt"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalDocuments.toLocaleString()}</h3>
            <p className="stat-label">Total Documents</p>
            <span className="stat-change positive">+{documents.filter(d => {
              const created = new Date(d.created_at);
              const lastMonth = new Date();
              lastMonth.setMonth(lastMonth.getMonth() - 1);
              return created > lastMonth;
            }).length} this month</span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <div className="stat-icon">
            <i className="fas fa-check-circle"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.verifiedDocuments}</h3>
            <p className="stat-label">Verified Documents</p>
            <span className="stat-change positive">
              {stats.totalDocuments > 0 ? Math.round((stats.verifiedDocuments / stats.totalDocuments) * 100) : 0}% verified
            </span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
          <div className="stat-icon">
            <i className="fas fa-clock"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.pendingVerifications}</h3>
            <p className="stat-label">Pending Verifications</p>
            <span className="stat-change neutral">Awaiting review</span>
          </div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="chart-card card animate-fadeInUp">
          <h3 className="chart-title">Recent Activity</h3>
          <div className="activity-list">
            {students.slice(0, 5).map((student, index) => (
              <div key={student.id} className="activity-item">
                <div className="activity-icon">
                  <i className="fas fa-user-plus"></i>
                </div>
                <div className="activity-content">
                  <p>New student added: {student.full_name}</p>
                  <span>{new Date(student.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {documents.slice(0, 3).map((doc, index) => (
              <div key={doc.id} className="activity-item">
                <div className="activity-icon">
                  <i className="fas fa-file-upload"></i>
                </div>
                <div className="activity-content">
                  <p>Document uploaded: {doc.document_type}</p>
                  <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <h3 className="chart-title">Institution Status</h3>
          <div className="status-info">
            <div className="status-item">
              <span className="status-label">Approval Status:</span>
              <span className={`status-badge ${institutionData?.approved_by_admin ? 'verified' : 'pending'}`}>
                {institutionData?.approved_by_admin ? 'Approved' : 'Pending Approval'}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Institution Code:</span>
              <span className="status-value">{institutionData?.code}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Contact Email:</span>
              <span className="status-value">{institutionData?.contact_email}</span>
            </div>
            {!institutionData?.approved_by_admin && (
              <div className="status-warning">
                <i className="fas fa-exclamation-triangle"></i>
                <p>Your institution is pending admin approval. Some features may be limited.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStudents = () => (
    <div className="students-content">
      <div className="students-header">
        <h3 className="students-title">Student Management</h3>
        <div className="students-actions">
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowAddStudent(true)}
            disabled={!institutionData?.approved_by_admin}
          >
            <i className="fas fa-plus"></i>
            Add Student
          </button>
        </div>
      </div>

      {showAddStudent && (
        <div className="add-student-modal">
          <div className="modal-content">
            <div className="modal-header">
              <h4>Add New Student</h4>
              <button
                className="close-btn"
                onClick={() => setShowAddStudent(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="student-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={newStudent.fullName}
                    onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Roll Number</label>
                  <input
                    type="text"
                    value={newStudent.rollNumber}
                    onChange={(e) => setNewStudent({ ...newStudent, rollNumber: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Course</label>
                  <input
                    type="text"
                    value={newStudent.course}
                    onChange={(e) => setNewStudent({ ...newStudent, course: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    value={newStudent.semester}
                    onChange={(e) => setNewStudent({ ...newStudent, semester: e.target.value })}
                    required
                  >
                    <option value="">Select Semester</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                      <option key={sem} value={sem}>Semester {sem}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Enrollment Year</label>
                <input
                  type="number"
                  value={newStudent.enrollmentYear}
                  onChange={(e) => setNewStudent({ ...newStudent, enrollmentYear: e.target.value })}
                  min="2000"
                  max={new Date().getFullYear() + 1}
                  required
                />
              </div>
              <div className="credential-info">
                <p><strong>Generated Credentials:</strong></p>
                <p>Email: {newStudent.rollNumber ? `${newStudent.rollNumber.toLowerCase()}@${institutionData?.code?.toLowerCase() || 'inst'}.edu` : 'Will be generated'}</p>
                <p>Password: {newStudent.rollNumber ? `${newStudent.rollNumber}@${newStudent.enrollmentYear}` : 'Will be generated'}</p>
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowAddStudent(false)}>Cancel</button>
                <button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="students-table card animate-fadeInUp">
        <div className="table-container">
          <table className="students-table-content">
            <thead>
              <tr>
                <th>Roll Number</th>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Documents</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7">Loading students...</td>
                </tr>
              )}
              {error && !loading && (
                <tr>
                  <td colSpan="7" style={{ color: 'var(--error-red)' }}>{error}</td>
                </tr>
              )}
              {!loading && !error && filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="7">No students found</td>
                </tr>
              )}
              {!loading && !error && filteredStudents.map((student, index) => (
                <tr key={student.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>{student.student_identifier}</td>
                  <td>{student.full_name}</td>
                  <td>{student.email}</td>
                  <td>
                    <span className={`status-badge ${student.status?.toLowerCase() || 'active'}`}>
                      {student.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td>
                    {documents.filter(d => d.student_id === student.id).length}
                  </td>
                  <td>{new Date(student.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="action-btn"
                        title="View Details"
                        onClick={() => viewStudentDetails(student)}
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button className="action-btn" title="Edit">
                        <i className="fas fa-edit"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Details Modal */}
      {showStudentDetails && selectedStudent && (
        <div className="student-details-modal">
          <div className="modal-content large">
            <div className="modal-header">
              <h4>Student Details - {selectedStudent.full_name}</h4>
              <button
                className="close-btn"
                onClick={() => setShowStudentDetails(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="student-details">
              <div className="details-section">
                <h5>Basic Information</h5>
                <div className="details-grid">
                  <div className="detail-item">
                    <label>Roll Number:</label>
                    <span>{selectedStudent.student_identifier}</span>
                  </div>
                  <div className="detail-item">
                    <label>Full Name:</label>
                    <span>{selectedStudent.full_name}</span>
                  </div>
                  <div className="detail-item">
                    <label>Email:</label>
                    <span>{selectedStudent.email}</span>
                  </div>
                  <div className="detail-item">
                    <label>Status:</label>
                    <span className={`status-badge ${selectedStudent.status?.toLowerCase() || 'active'}`}>
                      {selectedStudent.status || 'ACTIVE'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="details-section">
                <h5>Documents ({selectedStudent.documents?.length || 0})</h5>
                <div className="documents-list">
                  {selectedStudent.documents?.map(doc => (
                    <div key={doc.id} className="document-item">
                      <div className="doc-icon">
                        <i className="fas fa-file-alt"></i>
                      </div>
                      <div className="doc-info">
                        <span className="doc-name">{doc.file?.original_name}</span>
                        <span className="doc-type">{doc.document_type}</span>
                        <span className={`doc-status ${doc.verification_status?.toLowerCase()}`}>
                          {doc.verification_status}
                        </span>
                      </div>
                    </div>
                  )) || <p>No documents uploaded</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderDocuments = () => (
    <div className="documents-content">
      <div className="documents-header">
        <h3 className="documents-title">Document Management</h3>
        <div className="documents-actions">
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input type="text" placeholder="Search documents..." />
          </div>
        </div>
      </div>

      <div className="documents-table card animate-fadeInUp">
        <div className="table-container">
          <table className="documents-table-content">
            <thead>
              <tr>
                <th>Document</th>
                <th>Student</th>
                <th>Type</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc, index) => (
                <tr key={doc.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>
                    <div className="document-info">
                      <i className="fas fa-file-alt"></i>
                      <span>{doc.file?.original_name}</span>
                    </div>
                  </td>
                  <td>{doc.student?.full_name}</td>
                  <td>{doc.document_type}</td>
                  <td>
                    <span className={`status-badge ${doc.verification_status?.toLowerCase()}`}>
                      {doc.verification_status}
                    </span>
                  </td>
                  <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button className="action-btn" title="View">
                        <i className="fas fa-eye"></i>
                      </button>
                      <button className="action-btn" title="Download">
                        <i className="fas fa-download"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderVerifications = () => (
    <div className="verifications-content">
      <div className="verifications-header">
        <h3 className="verifications-title">Verification Requests</h3>
      </div>

      <div className="verifications-table card animate-fadeInUp">
        <div className="table-container">
          <table className="verifications-table-content">
            <thead>
              <tr>
                <th>Verification Code</th>
                <th>Student</th>
                <th>Document Type</th>
                <th>Requester</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map((verification, index) => (
                <tr key={verification.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>{verification.verification_code}</td>
                  <td>{verification.student?.full_name}</td>
                  <td>{verification.document?.document_type}</td>
                  <td>{verification.requester_email}</td>
                  <td>
                    <span className={`status-badge ${verification.status?.toLowerCase()}`}>
                      {verification.status}
                    </span>
                  </td>
                  <td>{new Date(verification.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button className="action-btn" title="View Details">
                        <i className="fas fa-eye"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="settings-content">
      <div className="settings-card card animate-fadeInUp">
        <h3 className="settings-title">Institution Settings</h3>
        {!institutionData?.approved_by_admin && (
          <div className="error-message" style={{ marginBottom: 16 }}>
            <i className="fas fa-exclamation-circle"></i>
            Your institute is pending admin approval. Features are limited until approval.
          </div>
        )}
        <div className="settings-form">
          <div className="form-group">
            <label>Institution Name</label>
            <input
              type="text"
              defaultValue={institutionData?.name}
              disabled={!institutionData?.approved_by_admin}
            />
          </div>
          <div className="form-group">
            <label>Institution Code</label>
            <input
              type="text"
              defaultValue={institutionData?.code}
              disabled={!institutionData?.approved_by_admin}
            />
          </div>
          <div className="form-group">
            <label>Contact Email</label>
            <input
              type="email"
              defaultValue={institutionData?.contact_email}
              disabled={!institutionData?.approved_by_admin}
            />
          </div>
          <div className="form-group">
            <label>Contact Phone</label>
            <input
              type="tel"
              defaultValue={institutionData?.contact_phone}
              disabled={!institutionData?.approved_by_admin}
            />
          </div>
          <button
            className="btn btn-primary"
            disabled={!institutionData?.approved_by_admin}
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'students':
        return renderStudents();
      case 'documents':
        return renderDocuments();
      case 'verifications':
        return renderVerifications();
      case 'settings':
        return renderSettings();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="institution-portal">
      <div className="portal-sidebar">
        <div className="sidebar-header">
          <div className="institution-logo">
            <i className="fas fa-university"></i>
            <span>Institution Portal</span>
          </div>
          <button
            className="sidebar-toggle"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            <i className="fas fa-bars"></i>
          </button>
        </div>

        <nav className={`sidebar-nav ${isSidebarOpen ? 'open' : ''}`}>
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                setIsSidebarOpen(false);
              }}
            >
              <i className={item.icon}></i>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div className="user-details">
              <span className="user-name">{institutionData?.name || user?.displayName || 'Institution'}</span>
              <span className="user-role">Institution Admin</span>
            </div>
          </div>
        </div>
      </div>

      <div className="portal-main">
        <div className="portal-header">
          <h1 className="portal-title">
            {sidebarItems.find(item => item.id === activeTab)?.label}
          </h1>
          <div className="portal-actions">
            <button className="btn btn-secondary">
              <i className="fas fa-bell"></i>
            </button>
            <Link to="/profile" className="btn btn-secondary">
              <i className="fas fa-user"></i>
            </Link>
            <button
              className="btn btn-secondary"
              onClick={async () => {
                try {
                  await signOut();
                  navigate('/login');
                } catch (error) {
                  console.error('Logout error:', error);
                  navigate('/login');
                }
              }}
              title="Logout"
            >
              <i className="fas fa-sign-out-alt"></i>
            </button>
          </div>
        </div>

        <div className="portal-content">
          {renderContent()}
        </div>
      </div>

      {/* Enhanced CSS Styles */}
      <style jsx>{`
        .institution-portal {
          display: flex;
          min-height: 100vh;
          background: var(--bg-secondary);
        }

        .portal-sidebar {
          width: 280px;
          background: var(--bg-primary);
          border-right: 1px solid var(--glass-border);
          display: flex;
          flex-direction: column;
          position: fixed;
          height: calc(100vh - 100px);
          z-index: 999;
          top: 100px;
          left: 0;
        }

        .sidebar-header {
          padding: var(--space-6);
          border-bottom: 1px solid var(--glass-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .institution-logo {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-lg);
          font-weight: 700;
          color: var(--text-primary);
        }

        .institution-logo i {
          color: var(--primary-purple);
          font-size: var(--font-size-xl);
        }

        .sidebar-toggle {
          display: none;
          background: none;
          border: none;
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
          cursor: pointer;
        }

        .sidebar-nav {
          flex: 1;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          border: none;
          background: none;
          border-radius: var(--radius-lg);
          color: var(--text-secondary);
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-normal);
          text-align: left;
          width: 100%;
          pointer-events: auto;
          position: relative;
          z-index: 1;
        }

        .nav-item:hover {
          background: var(--glass-bg);
          color: var(--text-primary);
          transform: translateX(4px);
        }

        .nav-item:active {
          transform: translateX(2px);
          background: var(--primary-gradient);
          color: white;
        }

        .nav-item.active {
          background: var(--primary-gradient);
          color: white;
        }

        .nav-item i {
          width: 20px;
          font-size: var(--font-size-lg);
        }

        .sidebar-footer {
          padding: var(--space-4);
          border-top: 1px solid var(--glass-border);
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .user-avatar {
          width: 40px;
          height: 40px;
          background: var(--primary-gradient);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .user-details {
          display: flex;
          flex-direction: column;
        }

        .user-name {
          font-weight: 600;
          color: var(--text-primary);
          font-size: var(--font-size-sm);
        }

        .user-role {
          font-size: var(--font-size-xs);
          color: var(--text-secondary);
        }

        .portal-main {
          flex: 1;
          margin-left: 280px;
          display: flex;
          flex-direction: column;
        }

        .portal-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--glass-border);
          padding: var(--space-6);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .portal-title {
          font-size: var(--font-size-3xl);
          font-weight: 800;
          color: var(--text-primary);
        }

        .portal-actions {
          display: flex;
          gap: var(--space-3);
        }

        .portal-content {
          flex: 1;
          padding: var(--space-8);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: var(--space-6);
          margin-bottom: var(--space-8);
        }

        .stat-card {
          padding: var(--space-6);
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }

        .stat-icon {
          width: 60px;
          height: 60px;
          background: var(--primary-gradient);
          border-radius: var(--radius-xl);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: var(--font-size-xl);
        }

        .stat-content {
          flex: 1;
        }

        .stat-value {
          font-size: var(--font-size-3xl);
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: var(--space-1);
        }

        .stat-label {
          color: var(--text-secondary);
          font-weight: 500;
          margin-bottom: var(--space-2);
        }

        .stat-change {
          font-size: var(--font-size-sm);
          font-weight: 600;
        }

        .stat-change.positive {
          color: var(--success-green);
        }

        .stat-change.neutral {
          color: var(--text-secondary);
        }

        .dashboard-charts {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--space-6);
        }

        .chart-card {
          padding: var(--space-6);
        }

        .chart-title {
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .activity-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .activity-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-3);
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
        }

        .activity-icon {
          width: 40px;
          height: 40px;
          background: var(--primary-gradient);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .activity-content p {
          margin: 0;
          font-weight: 500;
          color: var(--text-primary);
        }

        .activity-content span {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
        }

        .status-info {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .status-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .status-label {
          font-weight: 500;
          color: var(--text-secondary);
        }

        .status-value {
          font-weight: 600;
          color: var(--text-primary);
        }

        .status-badge {
          padding: var(--space-1) var(--space-3);
          border-radius: var(--radius-full);
          font-size: var(--font-size-sm);
          font-weight: 600;
        }

        .status-badge.verified {
          background: var(--success-green);
          color: white;
        }

        .status-badge.pending {
          background: var(--warning-yellow);
          color: var(--text-primary);
        }

        .status-badge.active {
          background: var(--success-green);
          color: white;
        }

        .status-warning {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-3);
          background: rgba(255, 193, 7, 0.1);
          border-radius: var(--radius-lg);
          color: var(--warning-yellow);
        }

        .students-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--space-6);
        }

        .students-title {
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
        }

        .students-actions {
          display: flex;
          gap: var(--space-4);
          align-items: center;
        }

        .search-box {
          position: relative;
          display: flex;
          align-items: center;
        }

        .search-box i {
          position: absolute;
          left: var(--space-3);
          color: var(--text-secondary);
        }

        .search-box input {
          padding: var(--space-2) var(--space-3) var(--space-2) var(--space-10);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-lg);
          background: var(--bg-primary);
          color: var(--text-primary);
          min-width: 250px;
        }

        .add-student-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .modal-content {
          background: var(--bg-primary);
          border-radius: var(--radius-xl);
          padding: var(--space-6);
          max-width: 600px;
          width: 90%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-content.large {
          max-width: 800px;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--space-6);
        }

        .modal-header h4 {
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
        }

        .close-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
          cursor: pointer;
          padding: var(--space-2);
        }

        .student-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-4);
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .form-group label {
          font-weight: 500;
          color: var(--text-primary);
        }

        .form-group input,
        .form-group select {
          padding: var(--space-3);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-lg);
          background: var(--bg-secondary);
          color: var(--text-primary);
        }

        .credential-info {
          background: var(--bg-tertiary);
          padding: var(--space-4);
          border-radius: var(--radius-lg);
          border-left: 4px solid var(--primary-purple);
        }

        .credential-info p {
          margin: var(--space-1) 0;
          font-size: var(--font-size-sm);
        }

        .form-actions {
          display: flex;
          gap: var(--space-3);
          justify-content: flex-end;
        }

        .form-actions button {
          padding: var(--space-3) var(--space-6);
          border-radius: var(--radius-lg);
          font-weight: 500;
          cursor: pointer;
        }

        .form-actions button[type="button"] {
          background: var(--bg-secondary);
          border: 1px solid var(--glass-border);
          color: var(--text-primary);
        }

        .form-actions button[type="submit"] {
          background: var(--primary-gradient);
          border: none;
          color: white;
        }

        .students-table {
          margin-top: var(--space-6);
        }

        .table-container {
          overflow-x: auto;
        }

        .students-table-content {
          width: 100%;
          border-collapse: collapse;
        }

        .students-table-content th,
        .students-table-content td {
          padding: var(--space-4);
          text-align: left;
          border-bottom: 1px solid var(--glass-border);
        }

        .students-table-content th {
          font-weight: 600;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
        }

        .students-table-content td {
          color: var(--text-primary);
        }

        .table-actions {
          display: flex;
          gap: var(--space-2);
        }

        .action-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: var(--space-2);
          border-radius: var(--radius-md);
          transition: all var(--transition-normal);
        }

        .action-btn:hover {
          background: var(--glass-bg);
          color: var(--primary-purple);
        }

        .student-details-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .student-details {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .details-section h5 {
          font-size: var(--font-size-lg);
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-4);
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .detail-item label {
          font-weight: 500;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }

        .detail-item span {
          color: var(--text-primary);
          font-weight: 500;
        }

        .documents-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .document-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-3);
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
        }

        .doc-icon {
          width: 40px;
          height: 40px;
          background: var(--primary-gradient);
          border-radius: var(--radius-lg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .doc-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .doc-name {
          font-weight: 500;
          color: var(--text-primary);
        }

        .doc-type {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
        }

        .doc-status {
          font-size: var(--font-size-sm);
          font-weight: 500;
          padding: var(--space-1) var(--space-2);
          border-radius: var(--radius-md);
        }

        .doc-status.verified {
          background: var(--success-green);
          color: white;
        }

        .doc-status.pending {
          background: var(--warning-yellow);
          color: var(--text-primary);
        }

        .documents-header,
        .verifications-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--space-6);
        }

        .documents-title,
        .verifications-title {
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
        }

        .documents-actions {
          display: flex;
          gap: var(--space-4);
          align-items: center;
        }

        .documents-table,
        .verifications-table {
          margin-top: var(--space-6);
        }

        .documents-table-content,
        .verifications-table-content {
          width: 100%;
          border-collapse: collapse;
        }

        .documents-table-content th,
        .documents-table-content td,
        .verifications-table-content th,
        .verifications-table-content td {
          padding: var(--space-4);
          text-align: left;
          border-bottom: 1px solid var(--glass-border);
        }

        .documents-table-content th,
        .verifications-table-content th {
          font-weight: 600;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
        }

        .documents-table-content td,
        .verifications-table-content td {
          color: var(--text-primary);
        }

        .document-info {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }

        .document-info i {
          color: var(--primary-purple);
        }

        .settings-card {
          max-width: 600px;
        }

        .settings-title {
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-6);
        }

        .settings-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .error-message {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-3);
          background: rgba(220, 53, 69, 0.1);
          border-radius: var(--radius-lg);
          color: var(--error-red);
        }

        @media (max-width: 768px) {
          .portal-sidebar {
            transform: translateX(-100%);
            transition: transform var(--transition-normal);
          }

          .portal-sidebar.open {
            transform: translateX(0);
          }

          .portal-main {
            margin-left: 0;
          }

          .sidebar-toggle {
            display: block;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .dashboard-charts {
            grid-template-columns: 1fr;
          }

          .form-row {
            grid-template-columns: 1fr;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default InstitutionPortal;