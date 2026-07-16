import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Save,
  Printer,
  Trash2,
  FileText,
  Image as ImageIcon,
  Share2,
  Download,
  X,
  CheckCircle2,
  Plus,
  BookOpen,
  ClipboardList
} from 'lucide-react';
import './App.css';

// Fixed 5E stages - names must match the source lesson plan exactly
const STAGES = [
  { key: 'engage', label: 'Engage' },
  { key: 'explore', label: 'Explore' },
  { key: 'explain', label: 'Explain' },
  { key: 'elaborate', label: 'Elaborate' },
  { key: 'evaluate', label: 'Evaluate' }
];

// Fixed columns - names must match the source lesson plan exactly
const COLUMNS = [
  { key: 'learningOutcomes', label: 'Learning Outcomes' },
  { key: 'facilitatorsActivity', label: 'Facilitators Activity' },
  { key: 'people', label: 'People' },
  { key: 'activityMaterials', label: 'Activity Materials Required' },
  { key: 'toolsTechniques', label: 'Tools and Techniques' },
  { key: 'materialsRequired', label: 'Materials Required' }
];

const createEmptyData = () => {
  const data = {};
  STAGES.forEach(stage => {
    data[stage.key] = {};
    COLUMNS.forEach(col => {
      data[stage.key][col.key] = '';
    });
  });
  return data;
};

const getFormattedDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Session Plan template row helpers
const createSessionRowId = () => 'srow_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

const createEmptySessionRow = () => ({
  id: createSessionRowId(),
  learningObjectives: '',
  activities: '',
  teachingMaterials: '',
  evalTechnique: '',
  evalTool: '',
  reflection: '',
  time: ''
});

const createEmptySessionMeta = () => ({
  className: '',
  unit: '',
  subunit: '',
  subject: '',
  date: getFormattedDate(),
  learningOutcome: ''
});

function App() {
  const [activeTab, setActiveTab] = useState('lesson'); // 'lesson' or 'session'

  // Lesson Plan (5E) state
  const [topic, setTopic] = useState('');
  const [std, setStd] = useState('');
  const [date, setDate] = useState(getFormattedDate());
  const [data, setData] = useState(createEmptyData());

  // Session Plan Template state
  const [sessionMeta, setSessionMeta] = useState(createEmptySessionMeta());
  const [objectives, setObjectives] = useState(['', '', '', '']);
  const [sessionRows, setSessionRows] = useState([
    createEmptySessionRow(),
    createEmptySessionRow(),
    createEmptySessionRow(),
    createEmptySessionRow()
  ]);

  const [toasts, setToasts] = useState([]);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareBtnRef = useRef(null);

  const showToast = (text, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Initial load from localStorage
  useEffect(() => {
    const savedTopic = localStorage.getItem('lesson_plan_topic');
    const savedStd = localStorage.getItem('lesson_plan_std');
    const savedDate = localStorage.getItem('lesson_plan_date');
    const savedData = localStorage.getItem('lesson_plan_data');

    if (savedTopic) setTopic(savedTopic);
    if (savedStd) setStd(savedStd);
    if (savedDate) setDate(savedDate);
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        setData({ ...createEmptyData(), ...parsed });
      } catch (e) {
        console.error('Error loading lesson plan data', e);
      }
    }

    const savedSessionMeta = localStorage.getItem('session_plan_meta');
    const savedObjectives = localStorage.getItem('session_plan_objectives');
    const savedSessionRows = localStorage.getItem('session_plan_rows');

    if (savedSessionMeta) {
      try {
        setSessionMeta({ ...createEmptySessionMeta(), ...JSON.parse(savedSessionMeta) });
      } catch (e) {
        console.error('Error loading session plan meta', e);
      }
    }
    if (savedObjectives) {
      try {
        const parsed = JSON.parse(savedObjectives);
        if (Array.isArray(parsed) && parsed.length > 0) setObjectives(parsed);
      } catch (e) {
        console.error('Error loading session plan objectives', e);
      }
    }
    if (savedSessionRows) {
      try {
        const parsed = JSON.parse(savedSessionRows);
        if (Array.isArray(parsed) && parsed.length > 0) setSessionRows(parsed);
      } catch (e) {
        console.error('Error loading session plan rows', e);
      }
    }

    const handleOutsideClick = (e) => {
      if (shareBtnRef.current && !shareBtnRef.current.contains(e.target)) {
        setShowShareMenu(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Auto-resize textareas during printing
  useEffect(() => {
    const handleBeforePrint = () => {
      const textareas = document.querySelectorAll('textarea');
      textareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = ta.scrollHeight + 'px';
      });
    };
    const handleAfterPrint = () => {
      const textareas = document.querySelectorAll('textarea');
      textareas.forEach(ta => {
        ta.style.height = '';
      });
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // Auto-save - Lesson Plan
  useEffect(() => {
    localStorage.setItem('lesson_plan_topic', topic);
  }, [topic]);

  useEffect(() => {
    localStorage.setItem('lesson_plan_std', std);
  }, [std]);

  useEffect(() => {
    localStorage.setItem('lesson_plan_date', date);
  }, [date]);

  useEffect(() => {
    localStorage.setItem('lesson_plan_data', JSON.stringify(data));
  }, [data]);

  // Auto-save - Session Plan
  useEffect(() => {
    localStorage.setItem('session_plan_meta', JSON.stringify(sessionMeta));
  }, [sessionMeta]);

  useEffect(() => {
    localStorage.setItem('session_plan_objectives', JSON.stringify(objectives));
  }, [objectives]);

  useEffect(() => {
    localStorage.setItem('session_plan_rows', JSON.stringify(sessionRows));
  }, [sessionRows]);

  const handleCellChange = (stageKey, field, value) => {
    setData(prev => ({
      ...prev,
      [stageKey]: {
        ...prev[stageKey],
        [field]: value
      }
    }));
  };

  const handleSessionMetaChange = (field, value) => {
    setSessionMeta(prev => ({ ...prev, [field]: value }));
  };

  const handleObjectiveChange = (idx, value) => {
    setObjectives(prev => prev.map((o, i) => (i === idx ? value : o)));
  };

  const handleSessionCellChange = (id, field, value) => {
    setSessionRows(prev => prev.map(row => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const handleAddSessionRow = () => {
    setSessionRows(prev => [...prev, createEmptySessionRow()]);
    showToast('Row added successfully');
  };

  const handleDeleteSessionRow = (id) => {
    setSessionRows(prev => {
      const updated = prev.filter(r => r.id !== id);
      return updated.length === 0 ? [createEmptySessionRow()] : updated;
    });
    showToast('Row deleted', 'info');
  };

  const handleManualSave = () => {
    localStorage.setItem('lesson_plan_topic', topic);
    localStorage.setItem('lesson_plan_std', std);
    localStorage.setItem('lesson_plan_date', date);
    localStorage.setItem('lesson_plan_data', JSON.stringify(data));
    localStorage.setItem('session_plan_meta', JSON.stringify(sessionMeta));
    localStorage.setItem('session_plan_objectives', JSON.stringify(objectives));
    localStorage.setItem('session_plan_rows', JSON.stringify(sessionRows));
    showToast('Saved successfully');
  };

  const handleClearAll = () => {
    if (activeTab === 'lesson') {
      if (window.confirm('Are you sure you want to clear the entire lesson plan? This action cannot be undone.')) {
        setTopic('');
        setStd('');
        setDate(getFormattedDate());
        setData(createEmptyData());
        localStorage.removeItem('lesson_plan_topic');
        localStorage.removeItem('lesson_plan_std');
        localStorage.removeItem('lesson_plan_date');
        localStorage.removeItem('lesson_plan_data');
        showToast('Lesson plan cleared', 'info');
      }
    } else {
      if (window.confirm('Are you sure you want to clear the entire session plan? This action cannot be undone.')) {
        setSessionMeta(createEmptySessionMeta());
        setObjectives(['', '', '', '']);
        setSessionRows([createEmptySessionRow(), createEmptySessionRow(), createEmptySessionRow(), createEmptySessionRow()]);
        localStorage.removeItem('session_plan_meta');
        localStorage.removeItem('session_plan_objectives');
        localStorage.removeItem('session_plan_rows');
        showToast('Session plan cleared', 'info');
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const prepareCaptureElement = async (element) => {
    const cloneWrapper = document.createElement('div');
    cloneWrapper.style.position = 'absolute';
    cloneWrapper.style.top = '-9999px';
    cloneWrapper.style.left = '0';
    cloneWrapper.style.width = '1100px';
    cloneWrapper.style.backgroundColor = '#ffffff';
    cloneWrapper.style.webkitTextSizeAdjust = '100%';
    cloneWrapper.style.textSizeAdjust = '100%';

    const clone = element.cloneNode(true);
    cloneWrapper.appendChild(clone);
    document.body.appendChild(cloneWrapper);

    const wrapper = clone.querySelector('.table-wrapper');
    if (wrapper) {
      wrapper.scrollLeft = 0;
    }

    clone.classList.add('capture-mode-abs');

    await new Promise(resolve => setTimeout(resolve, 200));

    try {
      const canvas = await html2canvas(cloneWrapper, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 1100,
        windowWidth: 1100
      });
      return canvas;
    } finally {
      document.body.removeChild(cloneWrapper);
    }
  };

  const getActiveContainerId = () => (activeTab === 'lesson' ? 'lesson-plan-container' : 'session-plan-container');

  const generatePdfBlob = async () => {
    const element = document.getElementById(getActiveContainerId());
    if (!element) return null;

    const canvas = await prepareCaptureElement(element);
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const margin = 10;
    const contentWidth = pdfWidth - (margin * 2);
    const ratio = contentWidth / canvas.width;
    const contentHeight = canvas.height * ratio;

    const pageLimitHeight = pdfHeight - (margin * 2);
    if (contentHeight <= pageLimitHeight) {
      pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight);
    } else {
      let remainingHeight = contentHeight;
      let position = margin;

      pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight);
      remainingHeight -= pageLimitHeight;

      while (remainingHeight > 0) {
        pdf.addPage();
        position = -pageLimitHeight + position;
        pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight);
        remainingHeight -= pageLimitHeight;
      }
    }

    return pdf.output('blob');
  };

  const getExportFilename = () => {
    if (activeTab === 'lesson') {
      const cleanTopic = topic.trim().replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
      return cleanTopic ? `lesson-plan-${cleanTopic}-${date}` : `lesson-plan-${date}`;
    }
    const cleanUnit = sessionMeta.unit.trim().replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
    return cleanUnit ? `session-plan-${cleanUnit}-${sessionMeta.date}` : `session-plan-${sessionMeta.date}`;
  };

  const handleDownloadPdf = async () => {
    try {
      showToast('Generating PDF file...', 'info');
      const blob = await generatePdfBlob();
      if (!blob) throw new Error('PDF generation failed');

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${getExportFilename()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('PDF downloaded successfully');
    } catch (err) {
      console.error(err);
      showToast('Failed to download PDF', 'error');
    }
  };

  const handleDownloadImage = async () => {
    try {
      showToast('Generating PNG image...', 'info');
      const element = document.getElementById(getActiveContainerId());
      if (!element) throw new Error('Table element not found');

      const canvas = await prepareCaptureElement(element);
      const url = canvas.toDataURL('image/png');

      const link = document.createElement('a');
      link.href = url;
      link.download = `${getExportFilename()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('Image downloaded successfully');
    } catch (err) {
      console.error(err);
      showToast('Failed to download image', 'error');
    }
  };

  const handleShareFile = async (format) => {
    const filename = getExportFilename();
    setShowShareMenu(false);

    try {
      let blob;
      let fullFilename;
      let mimeType;

      if (format === 'pdf') {
        showToast('Preparing PDF for sharing...', 'info');
        blob = await generatePdfBlob();
        fullFilename = `${filename}.pdf`;
        mimeType = 'application/pdf';
      } else if (format === 'png') {
        showToast('Preparing Image for sharing...', 'info');
        const element = document.getElementById(getActiveContainerId());
        const canvas = await prepareCaptureElement(element);
        blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        fullFilename = `${filename}.png`;
        mimeType = 'image/png';
      }

      if (!blob) throw new Error('Blob generation failed');

      const file = new File([blob], fullFilename, { type: mimeType });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: activeTab === 'lesson' ? 'Lesson Plan' : 'Session Plan',
          text: activeTab === 'lesson' ? `Lesson Plan: ${topic || 'Untitled'}` : `Session Plan: ${sessionMeta.unit || 'Untitled'}`
        });
        showToast('Shared successfully');
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fullFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        alert('Direct sharing is not supported on this device. File downloaded. Please share it manually through WhatsApp or any other app.');
      }
    } catch (err) {
      console.error(err);
      showToast('Sharing cancelled or failed', 'error');
    }
  };

  return (
    <div className="app-container">
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className="toast">
            {toast.type === 'success' && <CheckCircle2 size={16} style={{ color: '#0d9488' }} />}
            <span>{toast.text}</span>
            <button
              style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', padding: 0 }}
              onClick={() => removeToast(toast.id)}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      <header className="no-print">
        <h1>Lesson Plan Register</h1>
        <p className="subtitle">Fill in your 5E lesson plan or session plan template below, print, and download PDF or PNG copies.</p>
      </header>

      {/* Tab Selectors */}
      <div className="tab-container no-print">
        <button
          className={`tab-btn ${activeTab === 'lesson' ? 'active' : ''}`}
          onClick={() => setActiveTab('lesson')}
        >
          <BookOpen size={16} />
          Lesson Plan (5E)
        </button>
        <button
          className={`tab-btn ${activeTab === 'session' ? 'active' : ''}`}
          onClick={() => setActiveTab('session')}
        >
          <ClipboardList size={16} />
          Session Plan Template
        </button>
      </div>

      <div className="controls-card no-print">
        {activeTab === 'session' && (
          <button className="btn btn-primary" onClick={handleAddSessionRow}>
            <Plus size={18} />
            Add Row
          </button>
        )}

        <button className="btn btn-primary" style={{ backgroundColor: '#0f766e' }} onClick={handleManualSave}>
          <Save size={18} />
          Save
        </button>

        <button className="btn btn-secondary" onClick={handlePrint}>
          <Printer size={18} />
          Print
        </button>

        <span style={{ borderLeft: '1px solid #cbd5e1', height: '24px', margin: '0 0.5rem' }}></span>

        <button className="btn btn-pdf" onClick={handleDownloadPdf}>
          <Download size={16} />
          Download PDF
        </button>

        <button className="btn btn-image" onClick={handleDownloadImage}>
          <Download size={16} />
          Download Image
        </button>

        <div style={{ position: 'relative' }} ref={shareBtnRef}>
          <button className="btn btn-share" onClick={() => setShowShareMenu(!showShareMenu)}>
            <Share2 size={16} />
            Share
          </button>

          {showShareMenu && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: '0',
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
              padding: '0.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              zIndex: '100',
              marginTop: '0.25rem',
              minWidth: '150px'
            }}>
              <button
                style={{
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: '#334155',
                  cursor: 'pointer',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                onClick={() => handleShareFile('pdf')}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f1f5f9'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
              >
                <FileText size={14} style={{ color: '#e11d48' }} />
                Share PDF
              </button>
              <button
                style={{
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: '#334155',
                  cursor: 'pointer',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                onClick={() => handleShareFile('png')}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f1f5f9'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
              >
                <ImageIcon size={14} style={{ color: '#d97706' }} />
                Share Image
              </button>
            </div>
          )}
        </div>

        <span style={{ borderLeft: '1px solid #cbd5e1', height: '24px', margin: '0 0.5rem' }}></span>

        <button className="btn btn-danger" onClick={handleClearAll}>
          <Trash2 size={18} />
          Clear All
        </button>
      </div>

      {activeTab === 'lesson' ? (
        <div className="register-card print-area" id="lesson-plan-container">
          {/* Top meta bar - class & date */}
          <div className="lesson-meta-bar">
            <div className="meta-field-group">
              <span>Class/Std:</span>
              <input
                type="text"
                value={std}
                onChange={(e) => setStd(e.target.value)}
                className="meta-field-input no-capture-print"
                placeholder="e.g. 1st, 2nd"
              />
              <span className="meta-field-text capture-print-only-inline">{std || '____'}</span>
            </div>
            <div className="meta-field-group">
              <span>Date:</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">
                {date ? new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '____'}
              </span>
            </div>
          </div>

          {/* Title bar - the lesson plan topic input field */}
          <div className="lesson-title-bar">
            <span className="lesson-title-prefix">Lesson Plan:</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="lesson-title-input no-capture-print"
              placeholder="Enter lesson topic..."
            />
            <span className="lesson-title-text capture-print-only-inline">
              {topic || 'Untitled Lesson'}
            </span>
          </div>

          {/* Table layout wrapper */}
          <div className="table-wrapper">
            <table className="register-table lesson-table">
              <colgroup>
                <col className="col-1" />
                <col className="col-2" />
                <col className="col-3" />
                <col className="col-4" />
                <col className="col-5" />
                <col className="col-6" />
                <col className="col-7" />
              </colgroup>
              <thead>
                <tr>
                  <th>Stage</th>
                  {COLUMNS.map(col => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STAGES.map(stage => (
                  <tr key={stage.key} className={`row-${stage.key}`}>
                    <td>
                      <div className="stage-cell">{stage.label}</div>
                    </td>
                    {COLUMNS.map(col => (
                      <td key={col.key}>
                        <div className="cell-textarea-wrapper">
                          <textarea
                            value={data[stage.key][col.key]}
                            onChange={(e) => handleCellChange(stage.key, col.key, e.target.value)}
                            className="cell-textarea no-capture-print"
                            placeholder={`Enter ${col.label.toLowerCase()}...`}
                          />
                          <div className="cell-textarea-text capture-print-only-block">
                            {data[stage.key][col.key]}
                          </div>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom signature section */}
          <div className="signature-section">
            <div className="sig-block">
              <div>Class Teacher</div>
              <div className="sig-line">Signature: ______________________</div>
            </div>
            <div className="sig-block" style={{ textAlign: 'right' }}>
              <div>Head Master</div>
              <div className="sig-line">Signature: ______________________</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="register-card print-area" id="session-plan-container">
          {/* Template heading */}
          <div className="session-title-bar">Template for the Session plan</div>

          {/* Meta grid - Class / Unit / Subunit / Subject / Date / Learning outcome */}
          <div className="session-meta-grid">
            <div className="meta-item">
              <label>Class:</label>
              <input
                type="text"
                value={sessionMeta.className}
                onChange={(e) => handleSessionMetaChange('className', e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">{sessionMeta.className || '____'}</span>
            </div>
            <div className="meta-item">
              <label>Unit:</label>
              <input
                type="text"
                value={sessionMeta.unit}
                onChange={(e) => handleSessionMetaChange('unit', e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">{sessionMeta.unit || '____'}</span>
            </div>
            <div className="meta-item">
              <label>Subunit:</label>
              <input
                type="text"
                value={sessionMeta.subunit}
                onChange={(e) => handleSessionMetaChange('subunit', e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">{sessionMeta.subunit || '____'}</span>
            </div>
            <div className="meta-item">
              <label>Subject:</label>
              <input
                type="text"
                value={sessionMeta.subject}
                onChange={(e) => handleSessionMetaChange('subject', e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">{sessionMeta.subject || '____'}</span>
            </div>
            <div className="meta-item meta-item-empty"></div>
            <div className="meta-item">
              <label>Date:</label>
              <input
                type="date"
                value={sessionMeta.date}
                onChange={(e) => handleSessionMetaChange('date', e.target.value)}
                className="meta-field-input no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">
                {sessionMeta.date ? new Date(sessionMeta.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '____'}
              </span>
            </div>
            <div className="meta-item meta-item-wide">
              <label>Learning outcome:</label>
              <input
                type="text"
                value={sessionMeta.learningOutcome}
                onChange={(e) => handleSessionMetaChange('learningOutcome', e.target.value)}
                className="meta-field-input meta-field-input-wide no-capture-print"
              />
              <span className="meta-field-text capture-print-only-inline">{sessionMeta.learningOutcome || '____'}</span>
            </div>
          </div>

          {/* Specific Learning Objectives */}
          <div className="objectives-section">
            <div className="objectives-heading">Specific Learning Objectives: Students will be able to</div>
            {objectives.map((obj, idx) => (
              <div className="objective-line" key={idx}>
                <span className="objective-number">{idx + 1}.</span>
                <input
                  type="text"
                  value={obj}
                  onChange={(e) => handleObjectiveChange(idx, e.target.value)}
                  className="objective-input no-capture-print"
                  placeholder="......."
                />
                <span className="objective-text capture-print-only-inline">{obj || '.......'}</span>
              </div>
            ))}
          </div>

          {/* Session Plan Table */}
          <div className="table-wrapper">
            <table className="register-table session-table">
              <colgroup>
                <col className="scol-1" />
                <col className="scol-2" />
                <col className="scol-3" />
                <col className="scol-4" />
                <col className="scol-5" />
                <col className="scol-6" />
                <col className="scol-7" />
              </colgroup>
              <thead>
                <tr>
                  <th rowSpan="2">Learning Objectives</th>
                  <th rowSpan="2">Activities to Facilitate Learning</th>
                  <th rowSpan="2">Teaching - Learning Materials</th>
                  <th colSpan="2">Evaluation</th>
                  <th rowSpan="2">Teacher's Reflection</th>
                  <th rowSpan="2">Time</th>
                </tr>
                <tr>
                  <th>Technique</th>
                  <th>Tool</th>
                </tr>
              </thead>
              <tbody>
                {sessionRows.map(row => (
                  <tr key={row.id}>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.learningObjectives}
                          onChange={(e) => handleSessionCellChange(row.id, 'learningObjectives', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Enter learning objectives..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.learningObjectives}</div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.activities}
                          onChange={(e) => handleSessionCellChange(row.id, 'activities', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Enter activities to facilitate learning..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.activities}</div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.teachingMaterials}
                          onChange={(e) => handleSessionCellChange(row.id, 'teachingMaterials', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Enter teaching-learning materials..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.teachingMaterials}</div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.evalTechnique}
                          onChange={(e) => handleSessionCellChange(row.id, 'evalTechnique', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Technique..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.evalTechnique}</div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.evalTool}
                          onChange={(e) => handleSessionCellChange(row.id, 'evalTool', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Tool..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.evalTool}</div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-textarea-wrapper">
                        <textarea
                          value={row.reflection}
                          onChange={(e) => handleSessionCellChange(row.id, 'reflection', e.target.value)}
                          className="cell-textarea no-capture-print"
                          placeholder="Teacher's reflection..."
                        />
                        <div className="cell-textarea-text capture-print-only-block">{row.reflection}</div>
                      </div>
                    </td>
                    <td>
                      <div className="session-time-cell-container">
                        <input
                          type="text"
                          value={row.time}
                          onChange={(e) => handleSessionCellChange(row.id, 'time', e.target.value)}
                          className="session-time-input no-capture-print"
                          placeholder="e.g. 10 min"
                        />
                        <span className="session-time-text capture-print-only-inline">{row.time}</span>
                        <button
                          className="btn-row-delete no-print"
                          onClick={() => handleDeleteSessionRow(row.id)}
                          title="Delete Row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="footer-note no-print">
        <p>This web app operates entirely in your browser. All inputs are automatically saved locally.</p>
      </div>
    </div>
  );
}

export default App;
