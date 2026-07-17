import React, { useState, useEffect, useCallback } from 'react';
import { Search, Upload, FileDown, Trash2, FileText, Table, File } from 'lucide-react';
import TopBar from '../components/TopBar';
import { getDocuments, addDocument, deleteDocument } from '../utils/storage';
import type { Document } from '../types';
import { useToast } from '../context/ToastContext';
import { useVoiceAction } from '../hooks/useVoiceCommands';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const docCategoryLabels: Record<string, string> = {
  oficio: 'Oficio', informe: 'Informe', memorando: 'Memorando', acuerdo: 'Acuerdo', otro: 'Otro',
};

const docTypeIcon = (type: string) => {
  switch (type) {
    case 'pdf': return <FileText size={20} color="#f43f5e" />;
    case 'xlsx': return <Table size={20} color="#10b981" />;
    case 'docx': return <File size={20} color="#3b7ff5" />;
    default: return <File size={20} color="#94a3b8" />;
  }
};

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Documentos: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [newDoc, setNewDoc] = useState({ name: '', description: '', category: 'oficio' as Document['category'] });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { showToast } = useToast();

  const refresh = async () => {
    try {
      const data = await getDocuments();
      setDocuments(data);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => { refresh(); }, []);

  // ── Comandos de Voz ─────────────────────────────────
  useVoiceAction('open-upload-doc', useCallback(() => {
    setShowModal(true);
  }, []));

  useVoiceAction('close-modal', useCallback(() => {
    setShowModal(false);
  }, []));

  useVoiceAction('confirm-save', useCallback(() => {
    document.getElementById('btn-save-doc')?.click();
  }, []));

  useVoiceAction('search', useCallback((query?: string) => {
    if (query) setSearch(query);
    setTimeout(() => document.getElementById('input-search-docs')?.focus(), 100);
  }, []));

  useVoiceAction('clear-search', useCallback(() => {
    setSearch('');
    setCategory('todos');
  }, []));

  const filtered = documents.filter(d => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      (d.description || '').toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'todos' || d.category === category;
    return matchSearch && matchCat;
  });

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    if (!newDoc.name) {
      setNewDoc(prev => ({ ...prev, name: file.name.replace(/\.[^.]+$/, '') }));
    }
  };

  const getFileType = (file: File): Document['type'] => {
    if (file.name.endsWith('.pdf')) return 'pdf';
    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) return 'xlsx';
    if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) return 'docx';
    return 'otro';
  };

  const handleUpload = () => {
    if (!newDoc.name) { showToast('El nombre del documento es requerido.', 'error'); return; }

    const reader = new FileReader();
    const processUpload = async (dataUrl?: string) => {
      const doc: Document = {
        id: Date.now().toString(),
        name: newDoc.name,
        type: selectedFile ? getFileType(selectedFile) : 'otro',
        size: selectedFile?.size || 0,
        category: newDoc.category,
        description: newDoc.description,
        createdAt: new Date().toISOString(),
        dataUrl,
      };
      await addDocument(doc);
      await refresh();
      setShowModal(false);
      setSelectedFile(null);
      setNewDoc({ name: '', description: '', category: 'oficio' });
      showToast('Documento subido exitosamente.', 'success', '📄');
    };

    if (selectedFile) {
      reader.onload = e => processUpload(e.target?.result as string);
      reader.readAsDataURL(selectedFile);
    } else {
      processUpload();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este documento?')) return;
    await deleteDocument(id);
    await refresh();
    showToast('Documento eliminado.', 'info');
  };

  return (
    <>
      <TopBar title="Documentos" subtitle="Gestión documental oficial" />
      <main className="page-container">

        {/* Stats */}
        <div className="grid-4" style={{ marginBottom: '24px' }}>
          {[
            { label: 'Total documentos', value: documents.length, color: '#3b7ff5' },
            { label: 'PDFs', value: documents.filter(d => d.type === 'pdf').length, color: '#f43f5e' },
            { label: 'Word', value: documents.filter(d => d.type === 'docx').length, color: '#3b7ff5' },
            { label: 'Excel', value: documents.filter(d => d.type === 'xlsx').length, color: '#10b981' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-card-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-card-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button id="btn-subir-doc" className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Upload size={14} /> Subir documento
          </button>

          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input id="input-search-docs" className="form-input" style={{ paddingLeft: '36px' }} placeholder="Buscar documentos..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <select id="filter-doc-category" className="form-select" style={{ width: 'auto' }} value={category} onChange={e => setCategory(e.target.value)}>
            <option value="todos">Todas las categorías</option>
            {Object.entries(docCategoryLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        {/* Document Grid */}
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ marginTop: '60px' }}>
            <FileText size={48} color="#475569" />
            <h3>No hay documentos</h3>
            <p>{search ? 'No se encontraron resultados para tu búsqueda.' : 'Sube tu primer documento oficial.'}</p>
            <button className="btn btn-secondary" onClick={() => setShowModal(true)}>Subir documento</button>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map(doc => (
              <div key={doc.id} className="card" style={{ cursor: 'default' }}>
                <div style={{ display: 'flex', gap: '14px', marginBottom: '12px' }}>
                  <div style={{
                    width: '48px', height: '48px', borderRadius: '10px', flexShrink: 0,
                    background: doc.type === 'pdf' ? 'rgba(244,63,94,0.12)' : doc.type === 'xlsx' ? 'rgba(16,185,129,0.12)' : 'rgba(59,127,245,0.12)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {docTypeIcon(doc.type)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {doc.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      {doc.type.toUpperCase()} · {doc.size > 0 ? formatSize(doc.size) : 'Sin archivo'}
                    </div>
                  </div>
                </div>

                {doc.description && (
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '10px', lineHeight: '1.5' }}>
                    {doc.description}
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <span className="badge badge-blue">{docCategoryLabels[doc.category]}</span>
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                    {format(new Date(doc.createdAt), "dd MMM yyyy", { locale: es })}
                  </div>
                </div>

                <div className="divider" />

                <div style={{ display: 'flex', gap: '8px' }}>
                  {doc.dataUrl && (
                    <a
                      id={`btn-view-doc-${doc.id}`}
                      href={doc.dataUrl}
                      download={`${doc.name}.${doc.type}`}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      <FileDown size={13} /> Descargar
                    </a>
                  )}
                  <button
                    id={`btn-del-doc-${doc.id}`}
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(doc.id)}
                    title="Eliminar documento"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">📤 Subir Documento</h3>
                <button id="btn-close-doc-modal" className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>

              {/* Drag & Drop */}
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFileSelect(f); }}
                style={{
                  border: `2px dashed ${isDragging ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  borderRadius: '12px',
                  padding: '28px',
                  textAlign: 'center',
                  marginBottom: '20px',
                  background: isDragging ? 'rgba(59,127,245,0.05)' : 'rgba(255,255,255,0.02)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <Upload size={32} color={isDragging ? 'var(--color-accent)' : 'var(--color-text-muted)'} style={{ marginBottom: '10px' }} />
                <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>
                  {selectedFile ? (
                    <><strong style={{ color: 'var(--color-emerald)' }}>✓ {selectedFile.name}</strong> ({formatSize(selectedFile.size)})</>
                  ) : (
                    <>Arrastra un archivo aquí o <strong style={{ color: 'var(--color-accent)' }}>haz clic para seleccionar</strong></>
                  )}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  Soporta: PDF, Word (.docx), Excel (.xlsx)
                </div>
                <input id="file-input" type="file" accept=".pdf,.docx,.doc,.xlsx,.xls" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }} />
              </div>

              <div className="form-group">
                <label className="form-label">Nombre del documento *</label>
                <input id="input-doc-name" className="form-input" placeholder="Ej: Informe Anual 2026" value={newDoc.name} onChange={e => setNewDoc({ ...newDoc, name: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Categoría</label>
                <select id="input-doc-category" className="form-select" value={newDoc.category} onChange={e => setNewDoc({ ...newDoc, category: e.target.value as Document['category'] })}>
                  {Object.entries(docCategoryLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Descripción</label>
                <textarea id="input-doc-desc" className="form-textarea" placeholder="Descripción breve del documento..." value={newDoc.description} onChange={e => setNewDoc({ ...newDoc, description: e.target.value })} />
              </div>

              <div className="modal-footer">
                <button id="btn-cancel-doc-modal" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button id="btn-save-doc" className="btn btn-primary" onClick={handleUpload}>
                  <Upload size={14} /> Subir documento
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
};

export default Documentos;
