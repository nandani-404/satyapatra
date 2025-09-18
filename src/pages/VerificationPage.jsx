import React, { useState, useRef } from 'react';
import { uploadFile } from '../api/files.js';
import { useNavigate } from 'react-router-dom';

const VerificationPage = ({ user }) => {
  const [verificationMethod, setVerificationMethod] = useState('upload');
  const [formData, setFormData] = useState({
    certificateId: '',
    rollNo: '',
    studentName: ''
  });
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleVerify = async () => {
    setIsVerifying(true);
    
    try {
      if (verificationMethod === 'upload' && uploadedFile) {
        const body = new FormData();
        body.append('file', uploadedFile);
        const report = await uploadFile(body);
        navigate(`/report/${report.id}`, { state: { result: report } });
      } else {
        const result = {
          id: 'VER-' + Date.now(),
          status: 'suspicious',
          confidence: 70,
          details: {
            studentName: formData.studentName,
            rollNo: formData.rollNo,
            certificateId: formData.certificateId
          },
          mismatchedFields: []
        };
        navigate(`/report/${result.id}`, { state: { result } });
      }
    } catch (error) {
      console.error('Verification failed:', error);
    } finally {
      setIsVerifying(false);
    }
  };

  const isFormValid = () => {
    if (verificationMethod === 'upload') {
      return uploadedFile !== null;
    } else {
      return formData.certificateId && formData.rollNo && formData.studentName;
    }
  };

  return (
    <div className="verification-page">
      <div className="container">
        <div className="verification-header animate-fadeInUp">
          <h1 className="verification-title">
            <i className="fas fa-search"></i>
            Certificate Verification
          </h1>
          <p className="verification-subtitle">
            Verify the authenticity of academic certificates using our advanced AI-powered system
          </p>
        </div>

        <div className="verification-content">
          <div className="verification-card card animate-fadeInUp">
            <div className="verification-methods">
              <button
                className={`method-tab ${verificationMethod === 'upload' ? 'active' : ''}`}
                onClick={() => setVerificationMethod('upload')}
              >
                <i className="fas fa-upload"></i>
                Upload Certificate
              </button>
              <button
                className={`method-tab ${verificationMethod === 'manual' ? 'active' : ''}`}
                onClick={() => setVerificationMethod('manual')}
              >
                <i className="fas fa-keyboard"></i>
                Manual Entry
              </button>
            </div>

            {verificationMethod === 'upload' ? (
              <div className="upload-section">
                <div
                  className={`upload-zone ${dragActive ? 'drag-active' : ''} ${uploadedFile ? 'has-file' : ''}`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  
                  {uploadedFile ? (
                    <div className="upload-success">
                      <i className="fas fa-check-circle"></i>
                      <h3>File Uploaded Successfully</h3>
                      <p>{uploadedFile.name}</p>
                      <span className="file-size">
                        {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <i className="fas fa-cloud-upload-alt"></i>
                      <h3>Drag & Drop Certificate Here</h3>
                      <p>or click to browse files</p>
                      <div className="upload-formats">
                        <span>Supported: PDF, JPG, PNG</span>
                        <span>Max size: 10MB</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="upload-features">
                  <div className="feature-item">
                    <i className="fas fa-eye"></i>
                    <span>OCR Text Extraction</span>
                  </div>
                  <div className="feature-item">
                    <i className="fas fa-shield-alt"></i>
                    <span>Tamper Detection</span>
                  </div>
                  <div className="feature-item">
                    <i className="fas fa-link"></i>
                    <span>Blockchain Validation</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="manual-section">
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="certificateId" className="form-label">
                      <i className="fas fa-id-card"></i>
                      Certificate ID
                    </label>
                    <input
                      type="text"
                      id="certificateId"
                      name="certificateId"
                      value={formData.certificateId}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="Enter certificate ID"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="rollNo" className="form-label">
                      <i className="fas fa-hashtag"></i>
                      Roll Number
                    </label>
                    <input
                      type="text"
                      id="rollNo"
                      name="rollNo"
                      value={formData.rollNo}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="Enter roll number"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="studentName" className="form-label">
                      <i className="fas fa-user"></i>
                      Student Name
                    </label>
                    <input
                      type="text"
                      id="studentName"
                      name="studentName"
                      value={formData.studentName}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="Enter student name"
                    />
                  </div>
                </div>

                <div className="qr-section">
                  <div className="qr-scanner">
                    <i className="fas fa-qrcode"></i>
                    <span>Or scan QR code</span>
                    <button className="btn btn-secondary btn-sm">
                      <i className="fas fa-camera"></i>
                      Open Scanner
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="verification-actions">
              <button
                onClick={handleVerify}
                disabled={!isFormValid() || isVerifying}
                className="btn btn-primary btn-lg verify-btn"
              >
                {isVerifying ? (
                  <>
                    <div className="spinner"></div>
                    Verifying Certificate...
                  </>
                ) : (
                  <>
                    <i className="fas fa-search"></i>
                    Verify Now
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="verification-info card animate-slideInRight">
            <h3 className="info-title">
              <i className="fas fa-info-circle"></i>
              How It Works
            </h3>
            <div className="info-steps">
              <div className="step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h4>Upload or Enter Details</h4>
                  <p>Provide certificate file or manual details for verification</p>
                </div>
              </div>
              <div className="step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h4>AI Analysis</h4>
                  <p>Our AI extracts data and checks for tampering</p>
                </div>
              </div>
              <div className="step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h4>Blockchain Validation</h4>
                  <p>Verify against immutable blockchain records</p>
                </div>
              </div>
              <div className="step">
                <div className="step-number">4</div>
                <div className="step-content">
                  <h4>Get Results</h4>
                  <p>Receive detailed verification report</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .verification-page {
          min-height: 100vh;
          padding: var(--space-20) 0;
          background: var(--bg-secondary);
        }

        .verification-header {
          text-align: center;
          margin-bottom: var(--space-16);
        }

        .verification-title {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          font-size: var(--font-size-4xl);
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .verification-title i {
          color: var(--primary-blue);
        }

        .verification-subtitle {
          font-size: var(--font-size-xl);
          color: var(--text-secondary);
          max-width: 600px;
          margin: 0 auto;
        }

        .verification-content {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--space-8);
          max-width: 1200px;
          margin: 0 auto;
        }

        .verification-card {
          padding: var(--space-8);
        }

        .verification-methods {
          display: flex;
          gap: var(--space-2);
          margin-bottom: var(--space-8);
          background: var(--bg-tertiary);
          padding: var(--space-1);
          border-radius: var(--radius-lg);
        }

        .method-tab {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: var(--space-3) var(--space-4);
          border: none;
          background: transparent;
          border-radius: var(--radius-md);
          font-weight: 600;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all var(--transition-normal);
        }

        .method-tab.active {
          background: var(--bg-primary);
          color: var(--primary-blue);
          box-shadow: var(--shadow-sm);
        }

        .method-tab:hover:not(.active) {
          color: var(--text-primary);
        }

        .upload-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .upload-zone {
          border: 2px dashed var(--glass-border);
          border-radius: var(--radius-xl);
          padding: var(--space-12);
          text-align: center;
          cursor: pointer;
          transition: all var(--transition-normal);
          background: var(--glass-bg);
          backdrop-filter: blur(10px);
        }

        .upload-zone:hover {
          border-color: var(--primary-blue);
          background: rgba(59, 130, 246, 0.05);
        }

        .upload-zone.drag-active {
          border-color: var(--primary-blue);
          background: rgba(59, 130, 246, 0.1);
          transform: scale(1.02);
        }

        .upload-zone.has-file {
          border-color: var(--success-green);
          background: rgba(16, 185, 129, 0.05);
        }

        .upload-placeholder i {
          font-size: var(--font-size-5xl);
          color: var(--primary-blue);
          margin-bottom: var(--space-4);
        }

        .upload-placeholder h3 {
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-2);
        }

        .upload-placeholder p {
          color: var(--text-secondary);
          margin-bottom: var(--space-4);
        }

        .upload-formats {
          display: flex;
          gap: var(--space-4);
          justify-content: center;
          font-size: var(--font-size-sm);
          color: var(--text-light);
        }

        .upload-success {
          color: var(--success-green);
        }

        .upload-success i {
          font-size: var(--font-size-4xl);
          margin-bottom: var(--space-4);
        }

        .upload-success h3 {
          font-size: var(--font-size-xl);
          font-weight: 700;
          margin-bottom: var(--space-2);
        }

        .upload-success p {
          color: var(--text-primary);
          margin-bottom: var(--space-2);
        }

        .file-size {
          font-size: var(--font-size-sm);
          color: var(--text-light);
        }

        .upload-features {
          display: flex;
          justify-content: space-around;
          gap: var(--space-4);
        }

        .feature-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-2);
          text-align: center;
        }

        .feature-item i {
          color: var(--primary-blue);
          font-size: var(--font-size-xl);
        }

        .feature-item span {
          font-size: var(--font-size-sm);
          font-weight: 600;
          color: var(--text-secondary);
        }

        .manual-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .form-grid {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .form-label {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-weight: 600;
          color: var(--text-primary);
        }

        .form-label i {
          color: var(--primary-blue);
          width: 16px;
        }

        .qr-section {
          padding: var(--space-4);
          background: var(--glass-bg);
          border-radius: var(--radius-lg);
          text-align: center;
        }

        .qr-scanner {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-3);
        }

        .qr-scanner i {
          font-size: var(--font-size-3xl);
          color: var(--primary-blue);
        }

        .qr-scanner span {
          color: var(--text-secondary);
          font-weight: 500;
        }

        .verification-actions {
          margin-top: var(--space-8);
          text-align: center;
        }

        .verify-btn {
          min-width: 200px;
        }

        .verification-info {
          padding: var(--space-6);
          height: fit-content;
        }

        .info-title {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-6);
        }

        .info-title i {
          color: var(--primary-blue);
        }

        .info-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .step {
          display: flex;
          gap: var(--space-4);
          align-items: flex-start;
        }

        .step-number {
          width: 32px;
          height: 32px;
          background: var(--primary-gradient);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: var(--font-size-sm);
          flex-shrink: 0;
        }

        .step-content h4 {
          font-size: var(--font-size-base);
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: var(--space-1);
        }

        .step-content p {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
          line-height: 1.5;
        }

        @media (max-width: 768px) {
          .verification-content {
            grid-template-columns: 1fr;
            gap: var(--space-6);
          }

          .verification-methods {
            flex-direction: column;
          }

          .upload-features {
            flex-direction: column;
            gap: var(--space-3);
          }

          .verification-title {
            font-size: var(--font-size-3xl);
          }

          .verification-subtitle {
            font-size: var(--font-size-lg);
          }
        }
      `}</style>
    </div>
  );
};

export default VerificationPage;
