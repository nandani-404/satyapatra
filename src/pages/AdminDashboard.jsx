import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const AdminDashboard = ({ user }) => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // State management
  const [stats, setStats] = useState({
    totalInstitutions: 0,
    approvedInstitutions: 0,
    pendingInstitutions: 0,
    totalStudents: 0,
    totalDocuments: 0,
    verifiedDocuments: 0,
    totalVerifications: 0,
    fraudDetected: 0
  });

  const [institutions, setInstitutions] = useState([]);
  const [students, setStudents] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Filters and search
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [showInstitutionDetails, setShowInstitutionDetails] = useState(false);

  // Sync functionality
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);

  const sidebarItems = [
    { id: 'overview', label: 'Overview', icon: 'fas fa-chart-pie' },
    { id: 'institutions', label: 'Institutions', icon: 'fas fa-university' },
    { id: 'students', label: 'Students', icon: 'fas fa-users' },
    { id: 'documents', label: 'Documents', icon: 'fas fa-file-alt' },
    { id: 'verifications', label: 'Verifications', icon: 'fas fa-search' },
    { id: 'audit', label: 'Audit Logs', icon: 'fas fa-history' },
    { id: 'settings', label: 'Settings', icon: 'fas fa-cog' }
  ];

  // Load all data
  useEffect(() => {
    let mounted = true;
    
    async function loadData() {
      try {
        setLoading(true);
        setError('');

        // Get Firebase ID token for API authentication
        const token = await user?.getIdToken();
        if (!token) {
          throw new Error('Authentication token not available');
        }

        // Load institutions via API
        const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:8080';
        const institutionsResponse = await fetch(`${apiBase}/api/admin/institutes`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!institutionsResponse.ok) {
          const errorData = await institutionsResponse.json();
          throw new Error(errorData.error || 'Failed to load institutions');
        }

        const institutionsResult = await institutionsResponse.json();
        const institutionsData = institutionsResult.data || [];

        // Load students via API (if endpoint exists, otherwise use direct query for now)
        let studentsData = [];
        try {
          const studentsResponse = await fetch(`${apiBase}/api/admin/students`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          if (studentsResponse.ok) {
            const studentsResult = await studentsResponse.json();
            studentsData = studentsResult.data || [];
          } else {
            // Fallback to direct query if API endpoint doesn't exist
            const { data, error } = await supabase
              .from('students')
              .select(`
                *,
                institute:institutes(name, code)
              `)
              .order('created_at', { ascending: false });
            
            if (!error) studentsData = data || [];
          }
        } catch (e) {
          console.warn('Students API not available, using direct query:', e.message);
          // Fallback to direct query
          const { data, error } = await supabase
            .from('students')
            .select(`
              *,
              institute:institutes(name, code)
            `)
            .order('created_at', { ascending: false });
          
          if (!error) studentsData = data || [];
        }

        // Load documents (fallback to direct query for now)
        let documentsData = [];
        try {
          const { data, error } = await supabase
            .from('student_documents')
            .select(`
              *,
              student:students(full_name, student_identifier, institute:institutes(name)),
              file:file_metadata(original_name, file_size, mime_type)
            `)
            .order('created_at', { ascending: false });
          
          if (!error) documentsData = data || [];
        } catch (e) {
          console.warn('Failed to load documents:', e.message);
        }

        // Load verifications (fallback to direct query for now)
        let verificationsData = [];
        try {
          const { data, error } = await supabase
            .from('verification_requests')
            .select(`
              *,
              student:students(full_name, student_identifier, institute:institutes(name)),
              document:student_documents(document_type)
            `)
            .order('created_at', { ascending: false });
          
          if (!error) verificationsData = data || [];
        } catch (e) {
          console.warn('Failed to load verifications:', e.message);
        }

        // Load audit logs (fallback to direct query for now)
        let auditData = [];
        try {
          const { data, error } = await supabase
            .from('enhanced_audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);
          
          if (!error) auditData = data || [];
        } catch (e) {
          console.warn('Failed to load audit logs:', e.message);
        }

        // Load sync status
        await loadSyncStatus();

        if (!mounted) return;

        // Set data
        setInstitutions(institutionsData || []);
        setStudents(studentsData || []);
        setDocuments(documentsData || []);
        setVerifications(verificationsData || []);
        setAuditLogs(auditData || []);

        // Calculate stats (handle both API format and direct query format)
        const approvedInstitutions = institutionsData?.filter(i => i.approvedByAdmin || i.approved_by_admin).length || 0;
        const pendingInstitutions = institutionsData?.filter(i => !(i.approvedByAdmin || i.approved_by_admin)).length || 0;
        const verifiedDocuments = documentsData?.filter(d => d.verification_status === 'VERIFIED').length || 0;
        const fraudDetected = verificationsData?.filter(v => v.status === 'REJECTED').length || 0;

        setStats({
          totalInstitutions: institutionsData?.length || 0,
          approvedInstitutions,
          pendingInstitutions,
          totalStudents: studentsData?.length || 0,
          totalDocuments: documentsData?.length || 0,
          verifiedDocuments,
          totalVerifications: verificationsData?.length || 0,
          fraudDetected
        });

      } catch (e) {
        if (mounted) setError(e?.message || 'Failed to load data');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => { mounted = false; };
  }, []);

  // Load sync status
  const loadSyncStatus = async () => {
    try {
      // Get the Firebase ID token for authentication
      const token = await user?.getIdToken();
      
      const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:8080';
      const response = await fetch(`${apiBase}/api/admin/sync/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        setSyncStatus(result.data);
      } else {
        console.error('Sync status API error:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load sync status:', error);
    }
  };

  // Perform Firebase sync
  const performSync = async (syncType = 'full') => {
    try {
      setSyncing(true);
      setError('');

      // Get the Firebase ID token for authentication
      const token = await user?.getIdToken();

      const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:8080';
      const response = await fetch(`${apiBase}/api/admin/sync/firebase`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ syncType })
      });

      const result = await response.json();

      if (response.ok) {
        // Reload data after successful sync
        window.location.reload(); // Simple reload to refresh all data
      } else {
        throw new Error(result.error || 'Sync failed');
      }
    } catch (error) {
      setError(error.message || 'Failed to sync Firebase data');
    } finally {
      setSyncing(false);
      setShowSyncModal(false);
    }
  };

  // Approve/Reject institution
  const handleInstitutionAction = async (institutionId, action, reason = '') => {
    try {
      setLoading(true);
      
      // Get Firebase ID token for API authentication
      const token = await user?.getIdToken();
      if (!token) {
        throw new Error('Authentication token not available');
      }

      // Use the API endpoint for institution approval/rejection
      const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:8080';
      const response = await fetch(`${apiBase}/api/admin/institutes/${institutionId}/approve-reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action,
          reason: reason || (action === 'reject' ? 'Admin rejection' : undefined),
          notes: `${action === 'approve' ? 'Approved' : 'Rejected'} by admin via dashboard`
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to ${action} institution`);
      }

      const result = await response.json();

      // Update local state with the result from API
      const updatedInstitution = result.data;
      setInstitutions(prev => prev.map(inst => 
        inst.id === institutionId 
          ? { 
              ...inst, 
              approvedByAdmin: updatedInstitution.approvedByAdmin,
              approvedAt: updatedInstitution.approvedAt,
              rejectedAt: updatedInstitution.rejectedAt,
              rejectionReason: updatedInstitution.rejectionReason,
              status: updatedInstitution.status
            }
          : inst
      ));

      // Update stats
      if (action === 'approve') {
        setStats(prev => ({
          ...prev,
          approvedInstitutions: prev.approvedInstitutions + 1,
          pendingInstitutions: prev.pendingInstitutions - 1
        }));
      } else {
        setStats(prev => ({
          ...prev,
          pendingInstitutions: prev.pendingInstitutions - 1
        }));
      }

    } catch (e) {
      setError(e?.message || `Failed to ${action} institution`);
    } finally {
      setLoading(false);
    }
  };

  // View institution details
  const viewInstitutionDetails = async (institution) => {
    setSelectedInstitution(institution);
    setShowInstitutionDetails(true);
    
    // Load institution's students and documents
    try {
      const { data: institutionStudents, error: studentsError } = await supabase
        .from('students')
        .select(`
          *,
          _count_documents:student_documents(count)
        `)
        .eq('institute_id', institution.id);

      if (!studentsError) {
        setSelectedInstitution(prev => ({ ...prev, students: institutionStudents || [] }));
      }

      const { data: institutionDocs, error: docsError } = await supabase
        .from('student_documents')
        .select(`
          *,
          student:students(full_name, student_identifier),
          file:file_metadata(original_name, file_size)
        `)
        .in('student_id', (institutionStudents || []).map(s => s.id));

      if (!docsError) {
        setSelectedInstitution(prev => ({ ...prev, documents: institutionDocs || [] }));
      }
    } catch (e) {
      console.error('Failed to load institution details:', e);
    }
  };

  // Filter institutions
  const filteredInstitutions = institutions.filter(institution => {
    const isApproved = institution.approvedByAdmin || institution.approved_by_admin;
    const matchesFilter = institutionFilter === 'all' || 
      (institutionFilter === 'approved' && isApproved) ||
      (institutionFilter === 'pending' && !isApproved);
    
    const contactEmail = institution.contactEmail || institution.contact_email;
    const matchesSearch = !searchTerm || 
      institution.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      institution.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contactEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  const renderOverview = () => (
    <div className="overview-content">
      <div className="stats-grid">
        <div className="stat-card card animate-fadeInUp">
          <div className="stat-icon">
            <i className="fas fa-university"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalInstitutions.toLocaleString()}</h3>
            <p className="stat-label">Total Institutions</p>
            <span className="stat-change positive">
              {stats.approvedInstitutions} approved, {stats.pendingInstitutions} pending
            </span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <div className="stat-icon">
            <i className="fas fa-users"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalStudents.toLocaleString()}</h3>
            <p className="stat-label">Total Students</p>
            <span className="stat-change positive">
              +{students.filter(s => {
                const created = new Date(s.created_at);
                const lastMonth = new Date();
                lastMonth.setMonth(lastMonth.getMonth() - 1);
                return created > lastMonth;
              }).length} this month
            </span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <div className="stat-icon">
            <i className="fas fa-file-alt"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalDocuments.toLocaleString()}</h3>
            <p className="stat-label">Total Documents</p>
            <span className="stat-change positive">
              {stats.verifiedDocuments} verified ({stats.totalDocuments > 0 ? Math.round((stats.verifiedDocuments / stats.totalDocuments) * 100) : 0}%)
            </span>
          </div>
        </div>

        <div className="stat-card card animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
          <div className="stat-icon">
            <i className="fas fa-search"></i>
          </div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalVerifications.toLocaleString()}</h3>
            <p className="stat-label">Total Verifications</p>
            <span className="stat-change negative">
              {stats.fraudDetected} fraud detected
            </span>
          </div>
        </div>
      </div>

      <div className="overview-charts">
        <div className="chart-card card animate-fadeInUp">
          <h3 className="chart-title">Recent Activity</h3>
          <div className="activity-list">
            {auditLogs.slice(0, 10).map((log, index) => (
              <div key={log.id} className="activity-item">
                <div className="activity-icon">
                  <i className={getActionIcon(log.action)}></i>
                </div>
                <div className="activity-content">
                  <p>{formatAuditAction(log.action, log.target_name)}</p>
                  <span>{new Date(log.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <h3 className="chart-title">System Health</h3>
          <div className="health-metrics">
            <div className="health-item">
              <span className="health-label">System Status:</span>
              <span className="health-value healthy">Operational</span>
            </div>
            <div className="health-item">
              <span className="health-label">Database:</span>
              <span className="health-value healthy">Connected</span>
            </div>
            <div className="health-item">
              <span className="health-label">Storage:</span>
              <span className="health-value healthy">Available</span>
            </div>
            <div className="health-item">
              <span className="health-label">Last Backup:</span>
              <span className="health-value">2 hours ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderInstitutions = () => (
    <div className="institutions-content">
      <div className="institutions-header">
        <h3 className="institutions-title">Institution Management</h3>
        <div className="institutions-actions">
          <div className="filter-group">
            <select 
              value={institutionFilter} 
              onChange={(e) => setInstitutionFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Institutions</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
            </select>
          </div>
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input 
              type="text" 
              placeholder="Search institutions..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            className="btn btn-secondary"
            onClick={() => setShowSyncModal(true)}
            disabled={syncing}
          >
            <i className={`fas ${syncing ? 'fa-spinner fa-spin' : 'fa-sync-alt'}`}></i>
            {syncing ? 'Syncing...' : 'Sync Firebase'}
          </button>
        </div>
      </div>

      <div className="institutions-table card animate-fadeInUp">
        <div className="table-container">
          <table className="institutions-table-content">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Code</th>
                <th>Contact</th>
                <th>Students</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7">Loading institutions...</td>
                </tr>
              )}
              {error && !loading && (
                <tr>
                  <td colSpan="7" style={{ color: 'var(--error-red)' }}>{error}</td>
                </tr>
              )}
              {!loading && !error && filteredInstitutions.length === 0 && (
                <tr>
                  <td colSpan="7">No institutions found</td>
                </tr>
              )}
              {!loading && !error && filteredInstitutions.map((institution, index) => (
                <tr key={institution.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>
                    <div className="institution-info">
                      <div className="institution-avatar">
                        <i className="fas fa-university"></i>
                      </div>
                      <div>
                        <div className="institution-name">{institution.name}</div>
                        <div className="institution-email">{institution.contactEmail || institution.contact_email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{institution.code}</td>
                  <td>{institution.contactPhone || institution.contact_phone || 'N/A'}</td>
                  <td>{institution.studentCount || students.filter(s => s.institute_id === institution.id).length}</td>
                  <td>
                    <span className={`status-badge ${(institution.approvedByAdmin || institution.approved_by_admin) ? 'approved' : 'pending'}`}>
                      {(institution.approvedByAdmin || institution.approved_by_admin) ? 'Approved' : 'Pending'}
                    </span>
                  </td>
                  <td>{new Date(institution.createdAt || institution.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button 
                        className="action-btn" 
                        title="View Details"
                        onClick={() => viewInstitutionDetails(institution)}
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      {!(institution.approvedByAdmin || institution.approved_by_admin) && (
                        <>
                          <button 
                            className="action-btn approve" 
                            title="Approve"
                            onClick={() => handleInstitutionAction(institution.id, 'approve')}
                          >
                            <i className="fas fa-check"></i>
                          </button>
                          <button 
                            className="action-btn reject" 
                            title="Reject"
                            onClick={() => handleInstitutionAction(institution.id, 'reject', 'Admin rejection')}
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Institution Details Modal */}
      {showInstitutionDetails && selectedInstitution && (
        <div className="institution-details-modal">
          <div className="modal-content large">
            <div className="modal-header">
              <h4>Institution Details - {selectedInstitution.name}</h4>
              <button 
                className="close-btn"
                onClick={() => setShowInstitutionDetails(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="institution-details">
              <div className="details-section">
                <h5>Basic Information</h5>
                <div className="details-grid">
                  <div className="detail-item">
                    <label>Institution Name:</label>
                    <span>{selectedInstitution.name}</span>
                  </div>
                  <div className="detail-item">
                    <label>Code:</label>
                    <span>{selectedInstitution.code}</span>
                  </div>
                  <div className="detail-item">
                    <label>Contact Email:</label>
                    <span>{selectedInstitution.contact_email}</span>
                  </div>
                  <div className="detail-item">
                    <label>Contact Phone:</label>
                    <span>{selectedInstitution.contact_phone || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Status:</label>
                    <span className={`status-badge ${selectedInstitution.approved_by_admin ? 'approved' : 'pending'}`}>
                      {selectedInstitution.approved_by_admin ? 'Approved' : 'Pending'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Created:</label>
                    <span>{new Date(selectedInstitution.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              
              <div className="details-section">
                <h5>Students ({selectedInstitution.students?.length || 0})</h5>
                <div className="students-summary">
                  {selectedInstitution.students?.slice(0, 5).map(student => (
                    <div key={student.id} className="student-item">
                      <span className="student-name">{student.full_name}</span>
                      <span className="student-id">{student.student_identifier}</span>
                    </div>
                  )) || <p>No students found</p>}
                  {selectedInstitution.students?.length > 5 && (
                    <p>... and {selectedInstitution.students.length - 5} more</p>
                  )}
                </div>
              </div>

              <div className="details-section">
                <h5>Documents ({selectedInstitution.documents?.length || 0})</h5>
                <div className="documents-summary">
                  {selectedInstitution.documents?.slice(0, 5).map(doc => (
                    <div key={doc.id} className="document-item">
                      <span className="doc-name">{doc.file?.original_name}</span>
                      <span className="doc-student">{doc.student?.full_name}</span>
                      <span className={`doc-status ${doc.verification_status?.toLowerCase()}`}>
                        {doc.verification_status}
                      </span>
                    </div>
                  )) || <p>No documents found</p>}
                  {selectedInstitution.documents?.length > 5 && (
                    <p>... and {selectedInstitution.documents.length - 5} more</p>
                  )}
                </div>
              </div>

              {!selectedInstitution.approved_by_admin && (
                <div className="details-actions">
                  <button 
                    className="btn btn-success"
                    onClick={() => {
                      handleInstitutionAction(selectedInstitution.id, 'approve');
                      setShowInstitutionDetails(false);
                    }}
                  >
                    <i className="fas fa-check"></i>
                    Approve Institution
                  </button>
                  <button 
                    className="btn btn-danger"
                    onClick={() => {
                      handleInstitutionAction(selectedInstitution.id, 'reject', 'Admin rejection');
                      setShowInstitutionDetails(false);
                    }}
                  >
                    <i className="fas fa-times"></i>
                    Reject Institution
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Firebase Sync Modal */}
      {showSyncModal && (
        <div className="sync-modal">
          <div className="modal-content">
            <div className="modal-header">
              <h4>Sync Firebase Data</h4>
              <button 
                className="close-btn"
                onClick={() => setShowSyncModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="sync-content">
              <div className="sync-info">
                <h5>Current Status</h5>
                {syncStatus && (
                  <div className="status-grid">
                    <div className="status-item">
                      <span className="status-label">Firebase Available:</span>
                      <span className={`status-value ${syncStatus.firebaseAvailable ? 'success' : 'error'}`}>
                        {syncStatus.firebaseAvailable ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="status-item">
                      <span className="status-label">Supabase Users:</span>
                      <span className="status-value">{syncStatus.supabase.users}</span>
                    </div>
                    <div className="status-item">
                      <span className="status-label">Supabase Institutions:</span>
                      <span className="status-value">{syncStatus.supabase.institutions}</span>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="sync-options">
                <h5>Sync Options</h5>
                <p>Choose what to sync from Firebase to Supabase:</p>
                <div className="sync-buttons">
                  {syncStatus?.firebaseAvailable ? (
                    <>
                      <button 
                        className="btn btn-primary"
                        onClick={() => performSync('full')}
                        disabled={syncing}
                      >
                        <i className="fas fa-sync-alt"></i>
                        Full Sync (Users + Institutions)
                      </button>
                      <button 
                        className="btn btn-secondary"
                        onClick={() => performSync('users')}
                        disabled={syncing}
                      >
                        <i className="fas fa-users"></i>
                        Sync Users Only
                      </button>
                      <button 
                        className="btn btn-secondary"
                        onClick={() => performSync('institutions')}
                        disabled={syncing}
                      >
                        <i className="fas fa-university"></i>
                        Sync Institutions Only
                      </button>
                    </>
                  ) : (
                    <button 
                      className="btn btn-primary"
                      onClick={() => performSync('simple')}
                      disabled={syncing || !syncStatus?.simpleSyncAvailable}
                    >
                      <i className="fas fa-magic"></i>
                      Simple Sync (Create Missing Institutions)
                    </button>
                  )}
                </div>
                
                {syncStatus?.recommendations?.canUseSimpleSync && (
                  <div className="sync-recommendation">
                    <i className="fas fa-lightbulb"></i>
                    <p>Found {syncStatus.supabase.missingInstitutions} institute users without institution records. Use Simple Sync to create them.</p>
                  </div>
                )}
              </div>

              {!syncStatus?.firebaseAvailable && (
                <div className="sync-warning">
                  <i className="fas fa-exclamation-triangle"></i>
                  <p>Firebase Admin SDK is not configured. Please set up Firebase service account credentials to enable sync functionality.</p>
                </div>
              )}

              {error && (
                <div className="error-message">
                  <i className="fas fa-exclamation-circle"></i>
                  <p>{error}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderStudents = () => (
    <div className="students-content">
      <div className="students-header">
        <h3 className="students-title">Student Management</h3>
        <div className="students-stats">
          <div className="stat-item">
            <span className="stat-number">{stats.totalStudents}</span>
            <span className="stat-label">Total Students</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.totalDocuments}</span>
            <span className="stat-label">Documents</span>
          </div>
        </div>
      </div>

      <div className="students-table card animate-fadeInUp">
        <div className="table-container">
          <table className="students-table-content">
            <thead>
              <tr>
                <th>Student</th>
                <th>Institution</th>
                <th>Email</th>
                <th>Documents</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, index) => (
                <tr key={student.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>
                    <div className="student-info">
                      <div className="student-avatar">
                        <i className="fas fa-user"></i>
                      </div>
                      <div>
                        <div className="student-name">{student.full_name}</div>
                        <div className="student-id">{student.student_identifier}</div>
                      </div>
                    </div>
                  </td>
                  <td>{student.institute?.name}</td>
                  <td>{student.email}</td>
                  <td>{documents.filter(d => d.student_id === student.id).length}</td>
                  <td>
                    <span className={`status-badge ${student.status?.toLowerCase() || 'active'}`}>
                      {student.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td>{new Date(student.created_at).toLocaleDateString()}</td>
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

  const renderDocuments = () => (
    <div className="documents-content">
      <div className="documents-header">
        <h3 className="documents-title">Document Management</h3>
        <div className="documents-stats">
          <div className="stat-item">
            <span className="stat-number">{stats.totalDocuments}</span>
            <span className="stat-label">Total Documents</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.verifiedDocuments}</span>
            <span className="stat-label">Verified</span>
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
                <th>Institution</th>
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
                  <td>{doc.student?.institute?.name}</td>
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
        <div className="verifications-stats">
          <div className="stat-item">
            <span className="stat-number">{stats.totalVerifications}</span>
            <span className="stat-label">Total Requests</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.fraudDetected}</span>
            <span className="stat-label">Fraud Detected</span>
          </div>
        </div>
      </div>

      <div className="verifications-table card animate-fadeInUp">
        <div className="table-container">
          <table className="verifications-table-content">
            <thead>
              <tr>
                <th>Verification Code</th>
                <th>Student</th>
                <th>Institution</th>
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
                  <td>{verification.student?.institute?.name}</td>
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

  const renderAudit = () => (
    <div className="audit-content">
      <div className="audit-header">
        <h3 className="audit-title">Audit Logs</h3>
        <div className="audit-stats">
          <div className="stat-item">
            <span className="stat-number">{auditLogs.length}</span>
            <span className="stat-label">Recent Logs</span>
          </div>
        </div>
      </div>

      <div className="audit-table card animate-fadeInUp">
        <div className="table-container">
          <table className="audit-table-content">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log, index) => (
                <tr key={log.id} className="animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                  <td>{new Date(log.created_at).toLocaleString()}</td>
                  <td>{log.actor_email || 'System'}</td>
                  <td>{formatAuditAction(log.action)}</td>
                  <td>{log.target_name || log.target_id}</td>
                  <td>
                    <span className={`status-badge ${log.success ? 'success' : 'error'}`}>
                      {log.success ? 'Success' : 'Error'}
                    </span>
                  </td>
                  <td>
                    <button className="action-btn" title="View Details">
                      <i className="fas fa-eye"></i>
                    </button>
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
        <h3 className="settings-title">System Settings</h3>
        <div className="settings-form">
          <div className="form-group">
            <label>System Name</label>
            <input type="text" defaultValue="SatyaPatra Academia" />
          </div>
          <div className="form-group">
            <label>Admin Email</label>
            <input type="email" defaultValue={user?.email} />
          </div>
          <div className="form-group">
            <label>Auto-approve Institutions</label>
            <select>
              <option value="false">Manual Approval</option>
              <option value="true">Auto Approve</option>
            </select>
          </div>
          <div className="form-group">
            <label>Document Retention (days)</label>
            <input type="number" defaultValue="365" />
          </div>
          <button className="btn btn-primary">Save Settings</button>
        </div>
      </div>
    </div>
  );

  // Helper functions
  const getActionIcon = (action) => {
    switch (action) {
      case 'CREATE_INSTITUTE': return 'fas fa-plus';
      case 'APPROVE_INSTITUTE': return 'fas fa-check';
      case 'REJECT_INSTITUTE': return 'fas fa-times';
      case 'CREATE_STUDENT': return 'fas fa-user-plus';
      case 'FILE_UPLOAD': return 'fas fa-upload';
      case 'VERIFICATION_REQUEST': return 'fas fa-search';
      default: return 'fas fa-info';
    }
  };

  const formatAuditAction = (action, targetName = '') => {
    const actionMap = {
      'CREATE_INSTITUTE': 'Institution Created',
      'APPROVE_INSTITUTE': 'Institution Approved',
      'REJECT_INSTITUTE': 'Institution Rejected',
      'CREATE_STUDENT': 'Student Created',
      'FILE_UPLOAD': 'File Uploaded',
      'VERIFICATION_REQUEST': 'Verification Requested'
    };
    return actionMap[action] || action;
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'institutions':
        return renderInstitutions();
      case 'students':
        return renderStudents();
      case 'documents':
        return renderDocuments();
      case 'verifications':
        return renderVerifications();
      case 'audit':
        return renderAudit();
      case 'settings':
        return renderSettings();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="portal-sidebar">
        <div className="sidebar-header">
          <div className="admin-logo">
            <i className="fas fa-crown"></i>
            <span>Admin Dashboard</span>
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
              <i className="fas fa-user-shield"></i>
            </div>
            <div className="user-details">
              <span className="user-name">{user?.email}</span>
              <span className="user-role">System Administrator</span>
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
        .admin-dashboard {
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
          height: 100vh;
          z-index: 100;
        }

        .sidebar-header {
          padding: var(--space-6);
          border-bottom: 1px solid var(--glass-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .admin-logo {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-lg);
          font-weight: 700;
          color: var(--text-primary);
        }

        .admin-logo i {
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
        }

        .nav-item:hover {
          background: var(--glass-bg);
          color: var(--text-primary);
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

        .stat-change.negative {
          color: var(--error-red);
        }

        .overview-charts {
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
          max-height: 400px;
          overflow-y: auto;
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

        .health-metrics {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .health-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .health-label {
          font-weight: 500;
          color: var(--text-secondary);
        }

        .health-value {
          font-weight: 600;
          color: var(--text-primary);
        }

        .health-value.healthy {
          color: var(--success-green);
        }

        .institutions-header,
        .students-header,
        .documents-header,
        .verifications-header,
        .audit-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--space-6);
        }

        .institutions-title,
        .students-title,
        .documents-title,
        .verifications-title,
        .audit-title {
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
        }

        .institutions-actions {
          display: flex;
          gap: var(--space-4);
          align-items: center;
        }

        .filter-group {
          display: flex;
          gap: var(--space-2);
        }

        .filter-select {
          padding: var(--space-2) var(--space-3);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-lg);
          background: var(--bg-primary);
          color: var(--text-primary);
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

        .students-stats,
        .documents-stats,
        .verifications-stats,
        .audit-stats {
          display: flex;
          gap: var(--space-6);
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-1);
        }

        .stat-number {
          font-size: var(--font-size-2xl);
          font-weight: 800;
          color: var(--primary-purple);
        }

        .stat-label {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
        }

        .institutions-table,
        .students-table,
        .documents-table,
        .verifications-table,
        .audit-table {
          margin-top: var(--space-6);
        }

        .table-container {
          overflow-x: auto;
        }

        .institutions-table-content,
        .students-table-content,
        .documents-table-content,
        .verifications-table-content,
        .audit-table-content {
          width: 100%;
          border-collapse: collapse;
        }

        .institutions-table-content th,
        .institutions-table-content td,
        .students-table-content th,
        .students-table-content td,
        .documents-table-content th,
        .documents-table-content td,
        .verifications-table-content th,
        .verifications-table-content td,
        .audit-table-content th,
        .audit-table-content td {
          padding: var(--space-4);
          text-align: left;
          border-bottom: 1px solid var(--glass-border);
        }

        .institutions-table-content th,
        .students-table-content th,
        .documents-table-content th,
        .verifications-table-content th,
        .audit-table-content th {
          font-weight: 600;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
        }

        .institutions-table-content td,
        .students-table-content td,
        .documents-table-content td,
        .verifications-table-content td,
        .audit-table-content td {
          color: var(--text-primary);
        }

        .institution-info,
        .student-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .institution-avatar,
        .student-avatar {
          width: 40px;
          height: 40px;
          background: var(--primary-gradient);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .institution-name,
        .student-name {
          font-weight: 600;
          color: var(--text-primary);
        }

        .institution-email,
        .student-id {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
        }

        .status-badge {
          padding: var(--space-1) var(--space-3);
          border-radius: var(--radius-full);
          font-size: var(--font-size-sm);
          font-weight: 600;
        }

        .status-badge.approved {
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

        .status-badge.verified {
          background: var(--success-green);
          color: white;
        }

        .status-badge.success {
          background: var(--success-green);
          color: white;
        }

        .status-badge.error {
          background: var(--error-red);
          color: white;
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

        .action-btn.approve:hover {
          color: var(--success-green);
        }

        .action-btn.reject:hover {
          color: var(--error-red);
        }

        .institution-details-modal {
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
          max-width: 900px;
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

        .institution-details {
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

        .students-summary,
        .documents-summary {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .student-item,
        .document-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-3);
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
        }

        .student-name,
        .doc-name {
          font-weight: 500;
          color: var(--text-primary);
        }

        .student-id,
        .doc-student {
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

        .details-actions {
          display: flex;
          gap: var(--space-3);
          justify-content: flex-end;
          margin-top: var(--space-4);
        }

        .btn {
          padding: var(--space-3) var(--space-6);
          border-radius: var(--radius-lg);
          font-weight: 500;
          cursor: pointer;
          border: none;
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }

        .btn-success {
          background: var(--success-green);
          color: white;
        }

        .btn-danger {
          background: var(--error-red);
          color: white;
        }

        .btn-primary {
          background: var(--primary-gradient);
          color: white;
        }

        .btn-secondary {
          background: var(--bg-secondary);
          border: 1px solid var(--glass-border);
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

          .overview-charts {
            grid-template-columns: 1fr;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

          .institutions-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .students-stats,
          .documents-stats,
          .verifications-stats,
          .audit-stats {
            flex-direction: column;
            gap: var(--space-3);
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

        .sync-modal {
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
          backdrop-filter: blur(4px);
        }

        .sync-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .sync-info h5,
        .sync-options h5 {
          font-size: var(--font-size-lg);
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: var(--space-3);
        }

        .status-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: var(--space-3);
        }

        .status-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-3);
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
        }

        .status-label {
          font-weight: 500;
          color: var(--text-secondary);
        }

        .status-value {
          font-weight: 600;
          color: var(--text-primary);
        }

        .status-value.success {
          color: var(--success-green);
        }

        .status-value.error {
          color: var(--error-red);
        }

        .sync-options p {
          color: var(--text-secondary);
          margin-bottom: var(--space-4);
        }

        .sync-buttons {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .sync-buttons .btn {
          justify-content: flex-start;
          padding: var(--space-4) var(--space-6);
        }

        .sync-warning {
          display: flex;
          align-items: flex-start;
          gap: var(--space-3);
          padding: var(--space-4);
          background: rgba(245, 158, 11, 0.1);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: var(--radius-lg);
          color: #d97706;
        }

        .sync-warning i {
          font-size: var(--font-size-lg);
          margin-top: var(--space-1);
        }

        .sync-warning p {
          margin: 0;
          line-height: 1.5;
        }

        .sync-recommendation {
          display: flex;
          align-items: flex-start;
          gap: var(--space-3);
          padding: var(--space-4);
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          border-radius: var(--radius-lg);
          color: #059669;
          margin-top: var(--space-4);
        }

        .sync-recommendation i {
          font-size: var(--font-size-lg);
          margin-top: var(--space-1);
        }

        .sync-recommendation p {
          margin: 0;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;