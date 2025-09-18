import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const StudentPortal = () => {
    const navigate = useNavigate();
    const { user: authUser, signOut } = useAuth();
    const fileInputRef = useRef(null);

    // State management
    const [user, setUser] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [institutionInfo, setInstitutionInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [uploadingDoc, setUploadingDoc] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [documentType, setDocumentType] = useState('');
    const [activeTab, setActiveTab] = useState('dashboard');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [dragOver, setDragOver] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        verified: 0,
        pending: 0,
        rejected: 0
    });

    // Document types available for upload
    const documentTypes = [
        'Academic Transcript',
        'ID Card',
        'Birth Certificate',
        'Address Proof',
        'Medical Certificate',
        'Fee Receipt',
        'Scholarship Document',
        'Other'
    ];

    // Initialize portal data
    useEffect(() => {
        if (!authUser) {
            navigate('/login');
            return;
        }

        setUser(authUser);
        initializePortal();
    }, [authUser, navigate]);

    const initializePortal = async () => {
        setLoading(true);
        try {
            await Promise.all([
                fetchDocuments(),
                fetchInstitutionInfo(),
                fetchNotifications()
            ]);
        } catch (error) {
            console.error('Error initializing portal:', error);
            showNotification('Failed to load portal data', 'error');
        } finally {
            setLoading(false);
        }
    };



    const fetchDocuments = async () => {
        try {
            if (!authUser) return;

            const token = localStorage.getItem('token');
            const response = await fetch('/api/student-portal/documents', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const documentsData = await response.json();
                setDocuments(documentsData);

                // Calculate stats
                const newStats = {
                    total: documentsData.length,
                    verified: documentsData.filter(doc => doc.verification_status === 'verified').length,
                    pending: documentsData.filter(doc => doc.verification_status === 'pending').length,
                    rejected: documentsData.filter(doc => doc.verification_status === 'rejected').length
                };
                setStats(newStats);
            } else {
                throw new Error('Failed to fetch documents');
            }
        } catch (error) {
            console.error('Error fetching documents:', error);
            showNotification('Failed to load documents', 'error');
        }
    };

    const fetchInstitutionInfo = async () => {
        try {
            if (!authUser) return;

            const token = localStorage.getItem('token');
            const response = await fetch('/api/student-portal/institution', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const institutionData = await response.json();
                setInstitutionInfo(institutionData);
            } else {
                throw new Error('Failed to fetch institution info');
            }
        } catch (error) {
            console.error('Error fetching institution info:', error);
            showNotification('Failed to load institution information', 'error');
        }
    };

    const fetchNotifications = async () => {
        try {
            // Mock notifications for now - can be extended with real API
            const mockNotifications = [
                {
                    id: 1,
                    type: 'success',
                    message: 'Your Academic Transcript has been verified',
                    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
                },
                {
                    id: 2,
                    type: 'warning',
                    message: 'ID Card verification is pending review',
                    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
                }
            ];
            setNotifications(mockNotifications);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    // Utility functions
    const showNotification = useCallback((message, type = 'info') => {
        const notification = {
            id: Date.now(),
            type,
            message,
            timestamp: new Date().toISOString()
        };
        setNotifications(prev => [notification, ...prev.slice(0, 4)]);

        // Auto remove after 5 seconds
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== notification.id));
        }, 5000);
    }, []);

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            validateAndSetFile(file);
        }
    };

    const validateAndSetFile = (file) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
        const maxSize = 10 * 1024 * 1024; // 10MB

        if (!allowedTypes.includes(file.type)) {
            showNotification('Please select a valid file type (JPEG, PNG, or PDF)', 'error');
            return;
        }

        if (file.size > maxSize) {
            showNotification('File size must be less than 10MB', 'error');
            return;
        }

        setSelectedFile(file);
        showNotification(`File "${file.name}" selected successfully`, 'success');
    };

    // Drag and drop handlers
    const handleDragOver = (e) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            validateAndSetFile(files[0]);
        }
    };

    const handleDocumentUpload = async () => {
        if (!selectedFile || !documentType) {
            showNotification('Please select a file and document type', 'error');
            return;
        }

        setUploadingDoc(true);
        const formData = new FormData();
        formData.append('document', selectedFile);
        formData.append('document_type', documentType);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/student-portal/upload-document', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                showNotification('Document uploaded successfully!', 'success');
                setSelectedFile(null);
                setDocumentType('');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                await fetchDocuments(); // Refresh documents list
            } else {
                const error = await response.json();
                showNotification(`Upload failed: ${error.message}`, 'error');
            }
        } catch (error) {
            console.error('Error uploading document:', error);
            showNotification('Upload failed. Please try again.', 'error');
        } finally {
            setUploadingDoc(false);
        }
    };

    // Filter and search functions
    const filteredDocuments = documents.filter(doc => {
        const matchesSearch = doc.document_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc.original_name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterStatus === 'all' || doc.verification_status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    const getVerificationStatusColor = (status) => {
        switch (status) {
            case 'verified': return 'verification-status verified';
            case 'pending': return 'verification-status pending';
            case 'rejected': return 'verification-status rejected';
            default: return 'verification-status';
        }
    };

    const getVerificationStatusIcon = (status) => {
        switch (status) {
            case 'verified': return '✓';
            case 'pending': return '⏳';
            case 'rejected': return '✗';
            default: return '?';
        }
    };

    const getDocumentIcon = (type) => {
        switch (type.toLowerCase()) {
            case 'academic transcript': return '📜';
            case 'id card': return '🆔';
            case 'birth certificate': return '📋';
            case 'address proof': return '🏠';
            case 'medical certificate': return '🏥';
            case 'fee receipt': return '🧾';
            case 'scholarship document': return '🎓';
            default: return '📄';
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleLogout = async () => {
        try {
            await signOut();
            localStorage.removeItem('token');
            showNotification('Logged out successfully', 'success');
            navigate('/login');
        } catch (error) {
            console.error('Logout error:', error);
            navigate('/login');
        }
    };

    const handleDownloadDocument = async (doc) => {
        try {
            if (!doc.file_url) {
                showNotification('Document file not available', 'error');
                return;
            }

            const response = await fetch(doc.file_url);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = doc.original_name || `${doc.document_type}_${doc.id}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            showNotification('Document downloaded successfully', 'success');
        } catch (error) {
            console.error('Download error:', error);
            showNotification('Failed to download document', 'error');
        }
    };

    const clearSelectedFile = () => {
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    if (loading) {
        return (
            <div className="student-portal">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="student-portal">
            {/* Notifications */}
            <div className="fixed top-4 right-4 z-50 space-y-2">
                {notifications.map((notification) => (
                    <div
                        key={notification.id}
                        className={`toast toast-${notification.type} animate-slideInRight`}
                    >
                        <div className="flex items-center gap-3">
                            <span className="text-lg">
                                {notification.type === 'success' && '✅'}
                                {notification.type === 'error' && '❌'}
                                {notification.type === 'warning' && '⚠️'}
                                {notification.type === 'info' && 'ℹ️'}
                            </span>
                            <span className="font-medium">{notification.message}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modern Header */}
            <header className="student-portal-header sticky top-0 z-40">
                <div className="container mx-auto">
                    <div className="flex justify-between items-center py-6">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center text-white font-bold text-lg">
                                    🎓
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold gradient-text">Student Portal</h1>
                                    {user && (
                                        <p className="text-sm text-gray-600">Welcome back, {user.full_name}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="hidden md:flex items-center gap-2 text-sm text-gray-600">
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                Online
                            </div>
                            <button
                                onClick={handleLogout}
                                className="btn btn-secondary btn-sm"
                            >
                                <span>🚪</span>
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <div className="container mx-auto py-8">
                {/* Enhanced Navigation Tabs */}
                <div className="mb-8">
                    <nav className="flex space-x-1 bg-white/50 backdrop-blur-sm rounded-2xl p-2 border border-white/20">
                        {[
                            { id: 'dashboard', label: 'Dashboard', icon: '📊' },
                            { id: 'documents', label: 'Documents', icon: '📄' },
                            { id: 'institution', label: 'Institution', icon: '🏛️' },
                            { id: 'profile', label: 'Profile', icon: '👤' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`student-portal-nav flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${activeTab === tab.id
                                        ? 'active bg-white shadow-md text-blue-600'
                                        : 'text-gray-600 hover:text-blue-600 hover:bg-white/50'
                                    }`}
                            >
                                <span className="text-lg">{tab.icon}</span>
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                {/* Enhanced Dashboard Tab */}
                {activeTab === 'dashboard' && (
                    <div className="space-y-8 animate-fadeInUp">
                        {/* Enhanced Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="stats-card bg-gradient-to-br from-blue-50 to-blue-100">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="stats-number text-blue-600">{stats.total}</div>
                                        <div className="stats-label">Total Documents</div>
                                    </div>
                                    <div className="text-4xl text-blue-500">📄</div>
                                </div>
                            </div>

                            <div className="stats-card bg-gradient-to-br from-green-50 to-green-100">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="stats-number text-green-600">{stats.verified}</div>
                                        <div className="stats-label">Verified</div>
                                    </div>
                                    <div className="text-4xl text-green-500">✅</div>
                                </div>
                            </div>

                            <div className="stats-card bg-gradient-to-br from-yellow-50 to-yellow-100">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="stats-number text-yellow-600">{stats.pending}</div>
                                        <div className="stats-label">Pending</div>
                                    </div>
                                    <div className="text-4xl text-yellow-500">⏳</div>
                                </div>
                            </div>

                            <div className="stats-card bg-gradient-to-br from-red-50 to-red-100">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="stats-number text-red-600">{stats.rejected}</div>
                                        <div className="stats-label">Rejected</div>
                                    </div>
                                    <div className="text-4xl text-red-500">❌</div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="student-portal-card">
                            <h3 className="text-xl font-semibold mb-6 flex items-center gap-3">
                                <span className="text-2xl">⚡</span>
                                Quick Actions
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <button
                                    onClick={() => setActiveTab('documents')}
                                    className="btn btn-primary flex items-center justify-center gap-3 py-4"
                                >
                                    <span className="text-xl">📤</span>
                                    Upload Document
                                </button>
                                <button
                                    onClick={() => setActiveTab('documents')}
                                    className="btn btn-secondary flex items-center justify-center gap-3 py-4"
                                >
                                    <span className="text-xl">👁️</span>
                                    View Documents
                                </button>
                                <button
                                    onClick={() => setActiveTab('profile')}
                                    className="btn btn-secondary flex items-center justify-center gap-3 py-4"
                                >
                                    <span className="text-xl">⚙️</span>
                                    Update Profile
                                </button>
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="student-portal-card">
                            <h3 className="text-xl font-semibold mb-6 flex items-center gap-3">
                                <span className="text-2xl">📋</span>
                                Recent Documents
                            </h3>
                            <div className="space-y-4">
                                {documents.slice(0, 5).map((doc) => (
                                    <div key={doc.id} className="document-item">
                                        <div className="flex items-center gap-4">
                                            <div className="doc-icon">
                                                {getDocumentIcon(doc.document_type)}
                                            </div>
                                            <div className="doc-info">
                                                <div className="doc-name">{doc.document_type}</div>
                                                <div className="doc-type">
                                                    Uploaded: {formatDate(doc.created_at)}
                                                </div>
                                            </div>
                                        </div>
                                        <div className={getVerificationStatusColor(doc.verification_status)}>
                                            {getVerificationStatusIcon(doc.verification_status)} {doc.verification_status}
                                        </div>
                                    </div>
                                ))}
                                {documents.length === 0 && (
                                    <div className="empty-state">
                                        <div className="empty-state-icon">📄</div>
                                        <h3 className="empty-state-text">No documents yet</h3>
                                        <p className="empty-state-subtext">Upload your first document to get started</p>
                                        <button
                                            onClick={() => setActiveTab('documents')}
                                            className="btn btn-primary"
                                        >
                                            Upload Document
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Progress Overview */}
                        {documents.length > 0 && (
                            <div className="student-portal-card">
                                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3">
                                    <span className="text-2xl">📈</span>
                                    Verification Progress
                                </h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <span className="font-medium">Overall Progress</span>
                                        <span className="text-sm text-gray-600">
                                            {stats.verified} of {stats.total} verified
                                        </span>
                                    </div>
                                    <div className="progress-bar">
                                        <div
                                            className="progress-fill"
                                            style={{ width: `${stats.total > 0 ? (stats.verified / stats.total) * 100 : 0}%` }}
                                        ></div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-4 text-center text-sm">
                                        <div>
                                            <div className="font-semibold text-green-600">{stats.verified}</div>
                                            <div className="text-gray-600">Verified</div>
                                        </div>
                                        <div>
                                            <div className="font-semibold text-yellow-600">{stats.pending}</div>
                                            <div className="text-gray-600">Pending</div>
                                        </div>
                                        <div>
                                            <div className="font-semibold text-red-600">{stats.rejected}</div>
                                            <div className="text-gray-600">Rejected</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Enhanced Documents Tab */}
                {activeTab === 'documents' && (
                    <div className="space-y-8 animate-fadeInUp">
                        {/* Enhanced Document Upload Section */}
                        <div className="student-portal-card">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-semibold flex items-center gap-3">
                                    <span className="text-2xl">📤</span>
                                    Upload New Document
                                </h3>
                                <div className="text-sm text-gray-500">
                                    Max size: 10MB • Formats: PDF, JPG, PNG
                                </div>
                            </div>

                            {/* Enhanced Upload Area with Drag & Drop */}
                            <div
                                className={`upload-zone ${dragOver ? 'drag-over' : ''} ${selectedFile ? 'has-file' : ''}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    onChange={handleFileSelect}
                                    accept=".jpg,.jpeg,.png,.pdf"
                                    className="hidden"
                                />

                                <div className="upload-content">
                                    {selectedFile ? (
                                        <div className="selected-file-info">
                                            <div className="file-icon">
                                                {selectedFile.type.includes('pdf') ? '📄' : '🖼️'}
                                            </div>
                                            <div className="file-details">
                                                <div className="file-name">{selectedFile.name}</div>
                                                <div className="file-size">{formatFileSize(selectedFile.size)}</div>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    clearSelectedFile();
                                                }}
                                                className="remove-file-btn"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="upload-placeholder">
                                            <div className="upload-icon">📁</div>
                                            <div className="upload-text">
                                                <div className="upload-primary">Drop your document here</div>
                                                <div className="upload-secondary">or click to browse files</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Document Type Selection */}
                            <div className="mt-6">
                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                    Document Type *
                                </label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {documentTypes.map((type) => (
                                        <button
                                            key={type}
                                            onClick={() => setDocumentType(type)}
                                            className={`document-type-btn ${documentType === type ? 'selected' : ''}`}
                                        >
                                            <span className="doc-type-icon">{getDocumentIcon(type)}</span>
                                            <span className="doc-type-label">{type}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Upload Button */}
                            <div className="mt-6 flex justify-end">
                                <button
                                    onClick={handleDocumentUpload}
                                    disabled={!selectedFile || !documentType || uploadingDoc}
                                    className="btn btn-primary btn-lg"
                                >
                                    {uploadingDoc ? (
                                        <>
                                            <span className="animate-spin">⏳</span>
                                            Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <span>📤</span>
                                            Upload Document
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Enhanced Documents Management */}
                        <div className="student-portal-card">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                <h3 className="text-xl font-semibold flex items-center gap-3">
                                    <span className="text-2xl">📋</span>
                                    My Documents ({documents.length})
                                </h3>

                                {/* Search and Filter Controls */}
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="search-box">
                                        <span className="search-icon">🔍</span>
                                        <input
                                            type="text"
                                            placeholder="Search documents..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="search-input"
                                        />
                                    </div>
                                    <select
                                        value={filterStatus}
                                        onChange={(e) => setFilterStatus(e.target.value)}
                                        className="filter-select"
                                    >
                                        <option value="all">All Status</option>
                                        <option value="verified">✅ Verified</option>
                                        <option value="pending">⏳ Pending</option>
                                        <option value="rejected">❌ Rejected</option>
                                    </select>
                                </div>
                            </div>

                            {/* Documents Grid View */}
                            {filteredDocuments.length > 0 ? (
                                <div className="documents-grid">
                                    {filteredDocuments.map((doc) => (
                                        <div key={doc.id} className="document-card">
                                            <div className="document-header">
                                                <div className="doc-icon-large">
                                                    {getDocumentIcon(doc.document_type)}
                                                </div>
                                                <div className={`status-badge ${doc.verification_status}`}>
                                                    {getVerificationStatusIcon(doc.verification_status)}
                                                </div>
                                            </div>

                                            <div className="document-body">
                                                <h4 className="document-title">{doc.document_type}</h4>
                                                <p className="document-filename">{doc.original_name}</p>
                                                <div className="document-meta">
                                                    <span className="upload-date">
                                                        📅 {formatDate(doc.created_at)}
                                                    </span>
                                                    <span className="file-size">
                                                        📏 {formatFileSize(doc.file_size || 0)}
                                                    </span>
                                                </div>

                                                {doc.verification_notes && (
                                                    <div className="verification-notes">
                                                        <div className="notes-label">Notes:</div>
                                                        <div className="notes-content">{doc.verification_notes}</div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="document-actions">
                                                <button
                                                    onClick={() => window.open(doc.file_url, '_blank')}
                                                    className="action-btn view-btn"
                                                    title="View Document"
                                                >
                                                    👁️ View
                                                </button>
                                                <button
                                                    onClick={() => handleDownloadDocument(doc)}
                                                    className="action-btn download-btn"
                                                    title="Download Document"
                                                >
                                                    💾 Download
                                                </button>
                                                {doc.verification_status === 'rejected' && (
                                                    <button
                                                        onClick={() => {
                                                            setDocumentType(doc.document_type);
                                                            setActiveTab('documents');
                                                            showNotification('Please upload a new version of this document', 'info');
                                                        }}
                                                        className="action-btn reupload-btn"
                                                        title="Re-upload Document"
                                                    >
                                                        🔄 Re-upload
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <div className="empty-state-icon">
                                        {searchTerm || filterStatus !== 'all' ? '🔍' : '📄'}
                                    </div>
                                    <h3 className="empty-state-text">
                                        {searchTerm || filterStatus !== 'all'
                                            ? 'No documents match your search'
                                            : 'No documents uploaded yet'
                                        }
                                    </h3>
                                    <p className="empty-state-subtext">
                                        {searchTerm || filterStatus !== 'all'
                                            ? 'Try adjusting your search terms or filters'
                                            : 'Upload your first document to get started with verification'
                                        }
                                    </p>
                                    {(!searchTerm && filterStatus === 'all') && (
                                        <button
                                            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                            className="btn btn-primary"
                                        >
                                            <span>📤</span>
                                            Upload First Document
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Documents Summary */}
                            {documents.length > 0 && (
                                <div className="documents-summary">
                                    <div className="summary-stats">
                                        <div className="stat-item">
                                            <span className="stat-value">{stats.total}</span>
                                            <span className="stat-label">Total</span>
                                        </div>
                                        <div className="stat-item verified">
                                            <span className="stat-value">{stats.verified}</span>
                                            <span className="stat-label">Verified</span>
                                        </div>
                                        <div className="stat-item pending">
                                            <span className="stat-value">{stats.pending}</span>
                                            <span className="stat-label">Pending</span>
                                        </div>
                                        <div className="stat-item rejected">
                                            <span className="stat-value">{stats.rejected}</span>
                                            <span className="stat-label">Rejected</span>
                                        </div>
                                    </div>

                                    <div className="verification-progress">
                                        <div className="progress-label">
                                            Verification Progress: {stats.total > 0 ? Math.round((stats.verified / stats.total) * 100) : 0}%
                                        </div>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill verified"
                                                style={{ width: `${stats.total > 0 ? (stats.verified / stats.total) * 100 : 0}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Document Requirements Guide */}
                        <div className="student-portal-card">
                            <h3 className="text-xl font-semibold mb-6 flex items-center gap-3">
                                <span className="text-2xl">📋</span>
                                Document Requirements
                            </h3>
                            <div className="requirements-grid">
                                <div className="requirement-item">
                                    <div className="req-icon">📏</div>
                                    <div className="req-content">
                                        <h4>File Size</h4>
                                        <p>Maximum 10MB per document</p>
                                    </div>
                                </div>
                                <div className="requirement-item">
                                    <div className="req-icon">📄</div>
                                    <div className="req-content">
                                        <h4>File Format</h4>
                                        <p>PDF, JPG, PNG formats only</p>
                                    </div>
                                </div>
                                <div className="requirement-item">
                                    <div className="req-icon">🔍</div>
                                    <div className="req-content">
                                        <h4>Quality</h4>
                                        <p>Clear, readable, and complete documents</p>
                                    </div>
                                </div>
                                <div className="requirement-item">
                                    <div className="req-icon">✅</div>
                                    <div className="req-content">
                                        <h4>Authenticity</h4>
                                        <p>Original or certified copies only</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Institution Tab */}
                {activeTab === 'institution' && (
                    <div className="bg-white rounded-lg shadow">
                        <div className="px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">Institution Information</h3>
                        </div>
                        <div className="p-6">
                            {institutionInfo ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h4>
                                        <div className="space-y-3">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Institution Name</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.name}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Type</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.type}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Established</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.established_year}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Accreditation</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.accreditation}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h4>
                                        <div className="space-y-3">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Address</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.address}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Phone</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.phone}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Email</label>
                                                <p className="text-sm text-gray-900">{institutionInfo.email}</p>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Website</label>
                                                <a
                                                    href={institutionInfo.website}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm text-blue-600 hover:text-blue-800"
                                                >
                                                    {institutionInfo.website}
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                    {institutionInfo.description && (
                                        <div className="md:col-span-2">
                                            <h4 className="text-lg font-semibold text-gray-900 mb-4">About</h4>
                                            <p className="text-sm text-gray-700 leading-relaxed">{institutionInfo.description}</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-500">Institution information not available</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Profile Tab */}
                {activeTab === 'profile' && user && (
                    <div className="bg-white rounded-lg shadow">
                        <div className="px-6 py-4 border-b">
                            <h3 className="text-lg font-medium text-gray-900">My Profile</h3>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Full Name</label>
                                    <p className="text-sm text-gray-900">{user.full_name}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Email</label>
                                    <p className="text-sm text-gray-900">{user.email}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Student ID</label>
                                    <p className="text-sm text-gray-900">{user.student_id || 'Not assigned'}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Registration Date</label>
                                    <p className="text-sm text-gray-900">
                                        {new Date(user.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Account Status</label>
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.is_verified ? 'text-green-600 bg-green-100' : 'text-yellow-600 bg-yellow-100'
                                        }`}>
                                        {user.is_verified ? 'Verified' : 'Pending Verification'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentPortal; 