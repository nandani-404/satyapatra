import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

const VerificationReportPage = ({ user }) => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Get result from navigation state or fetch from API
    if (location.state?.result) {
      setResult(location.state.result);
      setIsLoading(false);
    } else {
      // Simulate fetching result by ID
      fetchResult();
    }
  }, [id, location.state]);

  const fetchResult = async () => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock result data
      const mockResult = {
        id: id,
        status: 'verified',
        confidence: 95,
        details: {
          studentName: 'John Doe',
          rollNo: 'CS2024001',
          course: 'Computer Science Engineering',
          issueDate: '2024-06-15',
          issuingInstitution: 'University of Technology',
          grade: 'A+',
          cgpa: '8.5',
          duration: '2020-2024',
          specialization: 'Software Engineering'
        },
        mismatchedFields: [],
        verificationDate: new Date().toISOString(),
        verifiedBy: 'AI Verification System',
        riskScore: 5
      };
      
      setResult(mockResult);
    } catch (error) {
      console.error('Failed to fetch result:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
        return 'fas fa-check-circle';
      case 'suspicious':
        return 'fas fa-exclamation-triangle';
      case 'forged':
        return 'fas fa-times-circle';
      default:
        return 'fas fa-question-circle';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified':
        return 'var(--success-green)';
      case 'suspicious':
        return 'var(--warning-yellow)';
      case 'forged':
        return 'var(--error-red)';
      default:
        return 'var(--text-light)';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'verified':
        return 'Verified';
      case 'suspicious':
        return 'Suspicious';
      case 'forged':
        return 'Forged';
      default:
        return 'Unknown';
    }
  };

  const getRiskLevel = (score) => {
    if (score <= 20) return { level: 'Low', color: 'var(--success-green)' };
    if (score <= 50) return { level: 'Medium', color: 'var(--warning-yellow)' };
    return { level: 'High', color: 'var(--error-red)' };
  };

  const handleDownloadReport = () => {
    // Simulate PDF generation and download
    const element = document.createElement('a');
    const file = new Blob(['Verification Report'], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `verification-report-${id}.pdf`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleNewVerification = () => {
    navigate('/verify');
  };

  if (isLoading) {
    return (
      <div className="verification-report-page">
        <div className="container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading verification report...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="verification-report-page">
        <div className="container">
          <div className="error-container">
            <i className="fas fa-exclamation-circle"></i>
            <h2>Report Not Found</h2>
            <p>The verification report you're looking for doesn't exist.</p>
            <button onClick={() => navigate('/verify')} className="btn btn-primary">
              Start New Verification
            </button>
          </div>
        </div>
      </div>
    );
  }

  const safeDetails = result.details || {};
  const mismatchedFields = Array.isArray(result.mismatchedFields) ? result.mismatchedFields : [];
  const verificationDate = result.verificationDate || new Date().toISOString();
  const computedRisk = Number.isFinite(result.riskScore) ? result.riskScore : Math.max(1, 100 - (result.confidence || 0));
  const verifiedBy = result.verifiedBy || 'Automated Verification';
  const riskLevel = getRiskLevel(computedRisk);
  const isInvalid = result.status === 'invalid';

  return (
    <div className="verification-report-page">
      <div className="container">
        <div className="report-header animate-fadeInUp">
          <div className="header-content">
            <h1 className="report-title">
              <i className="fas fa-file-alt"></i>
              Verification Report
            </h1>
            <p className="report-subtitle">
              Certificate verification completed on {new Date(result.verificationDate).toLocaleDateString()}
            </p>
          </div>
          <div className="header-actions">
            <button onClick={handleDownloadReport} className="btn btn-secondary">
              <i className="fas fa-download"></i>
              Download PDF
            </button>
            <button onClick={handleNewVerification} className="btn btn-primary">
              <i className="fas fa-plus"></i>
              New Verification
            </button>
          </div>
        </div>

        <div className="report-content">
          <div className="report-main">
            <div className={`status-card card animate-fadeInUp ${isInvalid ? 'invalid' : ''}`}>
              <div className="status-header">
                <div className="status-icon">
                  <i 
                    className={getStatusIcon(result.status)}
                    style={{ color: getStatusColor(result.status) }}
                  ></i>
                </div>
                <div className="status-info">
                  <h2 className="status-title">
                    {getStatusText(result.status)}
                  </h2>
                  <p className="status-description">
                    {result.status === 'verified' && 'This certificate has been successfully verified and is authentic.'}
                    {result.status === 'suspicious' && 'This certificate shows some inconsistencies that require further investigation.'}
                    {result.status === 'forged' && 'This certificate has been identified as fraudulent or tampered with.'}
                    {result.status === 'invalid' && 'The uploaded document appears to be a non-academic document (e.g., resume, invoice, ticket).'}
                  </p>
                </div>
              </div>
              
              <div className="confidence-meter">
                <div className="confidence-label">
                  <span>Confidence Level</span>
                  <span className="confidence-value">{result.confidence}%</span>
                </div>
                <div className="confidence-bar">
                  <div 
                    className="confidence-fill"
                    style={{ 
                      width: `${result.confidence}%`,
                      backgroundColor: getStatusColor(result.status)
                    }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="certificate-details card animate-fadeInUp">
              <h3 className="details-title">
                <i className="fas fa-graduation-cap"></i>
                Certificate Details
              </h3>
              <div className="details-grid">
                <div className="detail-item">
                  <label>Student Name</label>
                  <span className={mismatchedFields.includes('studentName') ? 'mismatched' : ''}>
                    {safeDetails.studentName || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Roll Number</label>
                  <span className={mismatchedFields.includes('rollNo') ? 'mismatched' : ''}>
                    {safeDetails.rollNo || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Course</label>
                  <span className={mismatchedFields.includes('course') ? 'mismatched' : ''}>
                    {safeDetails.course || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Issue Date</label>
                  <span className={mismatchedFields.includes('issueDate') ? 'mismatched' : ''}>
                    {safeDetails.issueDate ? new Date(safeDetails.issueDate).toLocaleDateString() : '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Issuing Institution</label>
                  <span className={mismatchedFields.includes('issuingInstitution') ? 'mismatched' : ''}>
                    {safeDetails.issuingInstitution || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Grade</label>
                  <span className={mismatchedFields.includes('grade') ? 'mismatched' : ''}>
                    {safeDetails.grade || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>CGPA</label>
                  <span className={mismatchedFields.includes('cgpa') ? 'mismatched' : ''}>
                    {safeDetails.cgpa || '—'}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Duration</label>
                  <span className={mismatchedFields.includes('duration') ? 'mismatched' : ''}>
                    {safeDetails.duration || '—'}
                  </span>
                </div>
              </div>
            </div>

            {mismatchedFields.length > 0 && (
              <div className="mismatch-warning card animate-fadeInUp">
                <div className="warning-header">
                  <i className="fas fa-exclamation-triangle"></i>
                  <h3>Fields Requiring Attention</h3>
                </div>
                <div className="mismatched-fields">
                  {mismatchedFields.map((field, index) => (
                    <div key={index} className="mismatched-field">
                      <i className="fas fa-times"></i>
                      <span>{field}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="report-sidebar">
            <div className="risk-assessment card animate-slideInRight">
              <h3 className="risk-title">
                <i className="fas fa-shield-alt"></i>
                Risk Assessment
              </h3>
              <div className="risk-score">
                <div className="risk-circle">
                  <div 
                    className="risk-progress"
                    style={{ 
                      background: `conic-gradient(${riskLevel.color} ${computedRisk * 3.6}deg, var(--bg-tertiary) 0deg)`
                    }}
                  >
                    <div className="risk-inner">
                      <span className="risk-value">{computedRisk}</span>
                      <span className="risk-label">Risk</span>
                    </div>
                  </div>
                </div>
                <div className="risk-level" style={{ color: riskLevel.color }}>
                  {riskLevel.level} Risk
                </div>
              </div>
            </div>

            <div className="verification-info card animate-slideInRight">
              <h3 className="info-title">
                <i className="fas fa-info-circle"></i>
                Verification Info
              </h3>
              <div className="info-list">
                <div className="info-item">
                  <label>Verification ID</label>
                  <span>{result.id}</span>
                </div>
                <div className="info-item">
                  <label>Verified By</label>
                  <span>{verifiedBy}</span>
                </div>
                <div className="info-item">
                  <label>Verification Date</label>
                  <span>{new Date(verificationDate).toLocaleString()}</span>
                </div>
                <div className="info-item">
                  <label>Confidence</label>
                  <span>{result.confidence}%</span>
                </div>
                {/* OCR preview intentionally removed for cleaner UI */}
              </div>
            </div>

            <div className="security-features card animate-slideInRight">
              <h3 className="security-title">
                <i className="fas fa-lock"></i>
                Security Features
              </h3>
              <div className="security-list">
                <div className="security-item">
                  <i className="fas fa-check"></i>
                  <span>OCR Validation</span>
                </div>
                <div className="security-item">
                  <i className="fas fa-check"></i>
                  <span>Blockchain Verification</span>
                </div>
                <div className="security-item">
                  <i className="fas fa-check"></i>
                  <span>Tamper Detection</span>
                </div>
                <div className="security-item">
                  <i className="fas fa-check"></i>
                  <span>Digital Signature</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .verification-report-page {
          min-height: 100vh;
          padding: var(--space-20) 0;
          background: var(--bg-secondary);
        }

        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          gap: var(--space-4);
        }

        .loading-container p {
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
        }

        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          text-align: center;
          gap: var(--space-4);
        }

        .error-container i {
          font-size: var(--font-size-5xl);
          color: var(--error-red);
        }

        .error-container h2 {
          font-size: var(--font-size-3xl);
          color: var(--text-primary);
        }

        .error-container p {
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
        }

        .report-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--space-12);
          gap: var(--space-6);
        }

        .header-content {
          flex: 1;
        }

        .report-title {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          font-size: var(--font-size-4xl);
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: var(--space-2);
        }

        .report-title i {
          color: var(--primary-blue);
        }

        .report-subtitle {
          font-size: var(--font-size-lg);
          color: var(--text-secondary);
        }

        .header-actions {
          display: flex;
          gap: var(--space-3);
        }

        .report-content {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--space-8);
        }

        .report-main {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .status-card {
          padding: var(--space-8);
        }

        .status-header {
          display: flex;
          gap: var(--space-6);
          margin-bottom: var(--space-6);
        }

        .status-icon {
          width: 80px;
          height: 80px;
          background: rgba(59, 130, 246, 0.1);
          border-radius: var(--radius-2xl);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .status-icon i {
          font-size: var(--font-size-3xl);
        }

        .status-info {
          flex: 1;
        }

        .status-title {
          font-size: var(--font-size-3xl);
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: var(--space-2);
        }

        .status-description {
          font-size: var(--font-size-lg);
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .confidence-meter {
          margin-top: var(--space-6);
        }

        .confidence-label {
          display: flex;
          justify-content: space-between;
          margin-bottom: var(--space-2);
        }

        .confidence-value {
          font-weight: 700;
          color: var(--text-primary);
        }

        .confidence-bar {
          width: 100%;
          height: 8px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-full);
          overflow: hidden;
        }

        .confidence-fill {
          height: 100%;
          border-radius: var(--radius-full);
          transition: width var(--transition-slow);
        }

        .certificate-details {
          padding: var(--space-8);
        }

        .details-title {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-6);
        }

        .details-title i {
          color: var(--primary-blue);
        }

        .details-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: var(--space-4);
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .detail-item label {
          font-weight: 600;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .detail-item span {
          font-size: var(--font-size-lg);
          color: var(--text-primary);
          font-weight: 500;
        }

        .detail-item span.mismatched {
          color: var(--error-red);
          text-decoration: underline;
          text-decoration-color: var(--error-red);
        }

        .mismatch-warning {
          padding: var(--space-6);
          background: rgba(245, 158, 11, 0.1);
          border: 1px solid rgba(245, 158, 11, 0.3);
        }

        .warning-header {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
        }

        .warning-header i {
          color: var(--warning-yellow);
          font-size: var(--font-size-xl);
        }

        .warning-header h3 {
          color: var(--warning-yellow);
          font-size: var(--font-size-xl);
          font-weight: 700;
        }

        .mismatched-fields {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-2);
        }

        .mismatched-field {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-2) var(--space-3);
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: var(--radius-lg);
          color: var(--error-red);
          font-weight: 600;
          font-size: var(--font-size-sm);
        }

        .report-sidebar {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .risk-assessment {
          padding: var(--space-6);
          text-align: center;
        }

        .risk-title {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-6);
        }

        .risk-title i {
          color: var(--primary-blue);
        }

        .risk-score {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-4);
        }

        .risk-circle {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .risk-progress {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .risk-inner {
          width: 80px;
          height: 80px;
          background: var(--bg-primary);
          border-radius: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .risk-value {
          font-size: var(--font-size-2xl);
          font-weight: 800;
          color: var(--text-primary);
        }

        .risk-label {
          font-size: var(--font-size-xs);
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .risk-level {
          font-size: var(--font-size-lg);
          font-weight: 700;
        }

        .verification-info, .security-features {
          padding: var(--space-6);
        }

        .info-title, .security-title {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-lg);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .info-title i, .security-title i {
          color: var(--primary-blue);
        }

        .info-list, .security-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .info-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-2) 0;
          border-bottom: 1px solid var(--glass-border);
        }

        .info-item:last-child {
          border-bottom: none;
        }

        .info-item label {
          font-weight: 600;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }

        .info-item span {
          color: var(--text-primary);
          font-weight: 500;
        }

        .security-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-2);
        }

        .security-item i {
          color: var(--success-green);
          width: 20px;
        }

        .security-item span {
          color: var(--text-primary);
          font-weight: 500;
        }

        @media (max-width: 768px) {
          .report-header {
            flex-direction: column;
            gap: var(--space-4);
          }

          .header-actions {
            width: 100%;
            justify-content: stretch;
          }

          .header-actions .btn {
            flex: 1;
          }

          .report-content {
            grid-template-columns: 1fr;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

          .status-header {
            flex-direction: column;
            text-align: center;
          }

          .status-icon {
            align-self: center;
          }
        }
      `}</style>
    </div>
  );
};

export default VerificationReportPage;
