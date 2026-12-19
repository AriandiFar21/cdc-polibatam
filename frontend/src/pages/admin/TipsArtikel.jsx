import React, { useState, useEffect, useMemo, useRef } from 'react';
import Header from '../../Admin/Header';
import Sidebar from '../../Admin/Sidebar';
import {
  FileText, CheckCircle2, Clock, Eye, Plus, Search,
  ChevronLeft, ChevronRight, Pencil, Trash2, X,
  AlertCircle, Calendar, User, Tag, TrendingUp, BookOpen,
  Upload, Image as ImageIcon, Link2,
  Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Undo2, Redo2, RemoveFormatting, Highlighter
} from 'lucide-react';

const SERVER_URL = 'http://localhost:5050';
const API_URL = `${SERVER_URL}/api/artikel`;

const KATEGORI_OPTIONS = [
  'CV & Resume',
  'Interview',
  'Dunia Kerja',
  'Personal Branding',
  'Soft Skills',
  'Magang'
];

const FONT_FAMILIES = [
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif', match: 'arial' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif', match: 'times' },
  { label: 'Georgia', value: 'Georgia, serif', match: 'georgia' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', match: 'verdana' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif', match: 'tahoma' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif', match: 'trebuchet' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace', match: 'courier' }
];

const FONT_SIZES = ['10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36'];

const BLOCK_STYLES = [
  { label: 'Teks Normal', value: 'p' },
  { label: 'Judul 1 (H1)', value: 'h1' },
  { label: 'Judul 2 (H2)', value: 'h2' },
  { label: 'Judul 3 (H3)', value: 'h3' },
  { label: 'Kutipan', value: 'blockquote' }
];

const ALLOWED_STYLE_PROPS = new Set([
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-align',
  'color',
  'background-color',
  'margin-left',
  'padding-left',
  'line-height'
]);

const RICH_CONTENT_CLASSES =
  'text-slate-800 leading-relaxed break-words ' +
  '[&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h1]:leading-tight ' +
  '[&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h2]:leading-snug ' +
  '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1 ' +
  '[&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-1.5 ' +
  '[&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-1.5 ' +
  '[&_blockquote]:border-l-4 [&_blockquote]:border-blue-300 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-2 ' +
  '[&_a]:text-blue-600 [&_a]:underline [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_u]:underline [&_s]:line-through';

const getImageUrl = (gambar) => {
  if (!gambar) return '';
  const trimmed = String(gambar).trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${SERVER_URL}${trimmed}`;
  }
  return `${SERVER_URL}/uploads/artikel/${trimmed}`;
};

const hasHtmlTags = (str) => /<[a-z][\s\S]*>/i.test(String(str || ''));

const stripHtml = (str) =>
  String(str || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeInitialHtml = (raw) => {
  const str = String(raw || '');
  if (!str.trim()) return '';
  if (hasHtmlTags(str)) return str;
  const escaped = str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped.replace(/\n/g, '<br>');
};

const sanitizeArticleHtml = (rawHtml) => {
  const html = normalizeInitialHtml(rawHtml);
  if (!html || typeof window === 'undefined') return '';

  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc
    .querySelectorAll(
      'script, style, iframe, object, embed, form, input, button, textarea, select, meta, link'
    )
    .forEach((el) => el.remove());

  doc.body.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value || '';

      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        return;
      }

      if (name === 'href' || name === 'src') {
        const lower = val.trim().toLowerCase();
        if (
          lower.startsWith('javascript:') ||
          lower.startsWith('vbscript:') ||
          lower.startsWith('data:text/html')
        ) {
          el.removeAttribute(attr.name);
        }
        return;
      }

      if (name === 'style') {
        const safeDecls = val
          .split(';')
          .map((d) => d.trim())
          .filter(Boolean)
          .filter((decl) => {
            const colonIdx = decl.indexOf(':');
            if (colonIdx === -1) return false;
            const prop = decl.slice(0, colonIdx).trim().toLowerCase();
            const propVal = decl.slice(colonIdx + 1).trim().toLowerCase();
            if (!ALLOWED_STYLE_PROPS.has(prop)) return false;
            if (propVal.includes('expression(') || propVal.includes('url(')) return false;
            return true;
          });
        if (safeDecls.length > 0) {
          el.setAttribute('style', safeDecls.join('; '));
        } else {
          el.removeAttribute('style');
        }
      }
    });

    if (el.tagName === 'A' && el.hasAttribute('href')) {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return doc.body.innerHTML;
};

// Thumbnail kecil untuk tabel dengan fallback ke kotak kode kategori
function ArtikelThumbnail({ gambar, alt, katStyle }) {
  const [imgError, setImgError] = useState(false);
  const src = getImageUrl(gambar);

  useEffect(() => {
    setImgError(false);
  }, [gambar]);

  if (!src || imgError) {
    return (
      <div
        className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 font-extrabold text-[10px] tracking-tight ${katStyle.box}`}
      >
        {katStyle.short}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setImgError(true)}
      className="w-12 h-12 rounded-xl border border-slate-200 object-cover flex-shrink-0 bg-slate-100"
    />
  );
}

// Komponen Rich Text Editor bergaya Microsoft Word / Google Docs
function RichTextEditor({ value, onChange, placeholder }) {
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const isInternalChangeRef = useRef(false);

  const [currentFont, setCurrentFont] = useState(FONT_FAMILIES[0].value);
  const [currentSize, setCurrentSize] = useState('14');
  const [currentBlock, setCurrentBlock] = useState('p');
  const [textColor, setTextColor] = useState('#1e293b');
  const [highlightColor, setHighlightColor] = useState('#fef08a');
  const [active, setActive] = useState({});

  useEffect(() => {
    if (!editorRef.current) return;
    if (isInternalChangeRef.current) {
      isInternalChangeRef.current = false;
      return;
    }
    const nextHtml = normalizeInitialHtml(value);
    if (editorRef.current.innerHTML !== nextHtml) {
      editorRef.current.innerHTML = nextHtml;
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    isInternalChangeRef.current = true;
    onChange(editorRef.current.innerHTML);
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const updateToolbarState = () => {
    saveSelection();
    try {
      setActive({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
        justifyFull: document.queryCommandState('justifyFull'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList')
      });

      const blockVal = String(document.queryCommandValue('formatBlock') || 'p')
        .replace(/[<>]/g, '')
        .toLowerCase();
      setCurrentBlock(['h1', 'h2', 'h3', 'blockquote'].includes(blockVal) ? blockVal : 'p');

      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
        const el =
          sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
        if (el) {
          const computed = window.getComputedStyle(el);
          const fam = (computed.fontFamily || '').toLowerCase();
          const matchedFont = FONT_FAMILIES.find((f) => fam.includes(f.match));
          if (matchedFont) setCurrentFont(matchedFont.value);

          const px = Math.round(parseFloat(computed.fontSize) || 14);
          setCurrentSize(String(px));
        }
      }
    } catch {
      // Abaikan jika browser belum memiliki range aktif
    }
  };

  useEffect(() => {
    document.addEventListener('selectionchange', updateToolbarState);
    return () => document.removeEventListener('selectionchange', updateToolbarState);
  });

  const runCommand = (cmd, val = null) => {
    restoreSelection();
    document.execCommand(cmd, false, val);
    emitChange();
    updateToolbarState();
  };

  const handleFontFamily = (fontValue) => {
    restoreSelection();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('fontName', false, fontValue);
    document.execCommand('styleWithCSS', false, false);
    setCurrentFont(fontValue);
    emitChange();
    saveSelection();
  };

  const handleFontSize = (pxValue) => {
    restoreSelection();
    const numeric = Number(pxValue);
    if (!Number.isFinite(numeric) || numeric < 8 || numeric > 72 || !editorRef.current) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (range && editorRef.current.contains(range.commonAncestorContainer)) {
        const span = document.createElement('span');
        span.style.fontSize = `${numeric}px`;
        span.appendChild(document.createTextNode('\u200B'));
        range.insertNode(span);
        const nextRange = document.createRange();
        nextRange.setStart(span.firstChild, 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    } else {
      document.execCommand('styleWithCSS', false, false);
      document.execCommand('fontSize', false, '7');
      editorRef.current.querySelectorAll('font[size="7"]').forEach((fontEl) => {
        const span = document.createElement('span');
        span.style.fontSize = `${numeric}px`;
        while (fontEl.firstChild) {
          span.appendChild(fontEl.firstChild);
        }
        span.querySelectorAll('[style]').forEach((child) => {
          if (child.style && child.style.fontSize) {
            child.style.fontSize = '';
            if (!child.getAttribute('style')?.trim()) child.removeAttribute('style');
          }
        });
        fontEl.parentNode.replaceChild(span, fontEl);
      });
      editorRef.current.querySelectorAll('span').forEach((s) => {
        if (
          s.style.fontSize === 'xxx-large' ||
          s.style.fontSize === '-webkit-xxx-large'
        ) {
          s.style.fontSize = `${numeric}px`;
        }
      });
    }

    setCurrentSize(String(numeric));
    emitChange();
    saveSelection();
  };

  const stepFontSize = (delta) => {
    const cur = Number(currentSize) || 14;
    const next = Math.min(36, Math.max(10, cur + delta));
    handleFontSize(next);
  };

  const handleBlockStyle = (tag) => {
    restoreSelection();
    document.execCommand('formatBlock', false, `<${tag}>`);
    setCurrentBlock(tag);
    emitChange();
    saveSelection();
  };

  const handleColor = (cmd, color) => {
    restoreSelection();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(cmd, false, color);
    document.execCommand('styleWithCSS', false, false);
    emitChange();
    saveSelection();
  };

  const handleInsertLink = () => {
    restoreSelection();
    const raw = window.prompt('Masukkan URL tautan (contoh: https://polibatam.ac.id):');
    if (!raw) return;
    let url = raw.trim();
    if (/^javascript:/i.test(url) || /^vbscript:/i.test(url)) {
      alert('URL tidak valid.');
      return;
    }
    if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) {
      url = `https://${url}`;
    }
    document.execCommand('createLink', false, url);
    emitChange();
    saveSelection();
  };

  const btnCls = (isOn) =>
    `p-1.5 rounded-md border transition-colors cursor-pointer ${
      isOn
        ? 'bg-blue-100 text-blue-700 border-blue-300'
        : 'bg-white text-slate-600 border-transparent hover:bg-slate-100 hover:border-slate-200'
    }`;

  const sizeOptions = FONT_SIZES.includes(currentSize)
    ? FONT_SIZES
    : [...FONT_SIZES, currentSize].sort((a, b) => Number(a) - Number(b));

  return (
    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-blue-500">
      {/* Toolbar gaya Word / Docs */}
      <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1.5">
        {/* Undo / Redo */}
        <button
          type="button"
          title="Undo"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('undo')}
          className={btnCls(false)}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Redo"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('redo')}
          className={btnCls(false)}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-0.5" />

        {/* Gaya Paragraf / Heading */}
        <select
          title="Gaya Teks"
          value={currentBlock}
          onMouseDown={saveSelection}
          onChange={(e) => handleBlockStyle(e.target.value)}
          className="text-[11px] font-medium bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          {BLOCK_STYLES.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>

        {/* Font Family */}
        <select
          title="Jenis Font"
          value={currentFont}
          onMouseDown={saveSelection}
          onChange={(e) => handleFontFamily(e.target.value)}
          className="text-[11px] font-medium bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 max-w-[130px] focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.label} value={f.value} style={{ fontFamily: f.value }}>
              {f.label}
            </option>
          ))}
        </select>

        {/* Font Size (Dropdown + Tombol A- / A+) */}
        <div className="flex items-center border border-slate-200 rounded-md bg-white overflow-hidden">
          <button
            type="button"
            title="Perkecil Ukuran Font"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => stepFontSize(-2)}
            className="px-1.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            A-
          </button>
          <select
            title="Ukuran Font (px)"
            value={currentSize}
            onMouseDown={saveSelection}
            onChange={(e) => handleFontSize(e.target.value)}
            className="text-[11px] font-semibold bg-white border-x border-slate-200 px-1.5 py-1 text-slate-700 focus:outline-none cursor-pointer"
          >
            {sizeOptions.map((sz) => (
              <option key={sz} value={sz}>
                {sz}px
              </option>
            ))}
          </select>
          <button
            type="button"
            title="Perbesar Ukuran Font"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => stepFontSize(2)}
            className="px-1.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            A+
          </button>
        </div>

        <span className="w-px h-5 bg-slate-200 mx-0.5" />

        {/* Bold, Italic, Underline, Strikethrough */}
        <button
          type="button"
          title="Tebal (Ctrl+B)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('bold')}
          className={btnCls(active.bold)}
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Miring (Ctrl+I)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('italic')}
          className={btnCls(active.italic)}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Garis Bawah (Ctrl+U)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('underline')}
          className={btnCls(active.underline)}
        >
          <Underline className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Coret"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('strikeThrough')}
          className={btnCls(active.strikeThrough)}
        >
          <Strikethrough className="w-3.5 h-3.5" />
        </button>

        {/* Warna Teks & Stabilo */}
        <label
          title="Warna Teks"
          onMouseDown={saveSelection}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
        >
          <span
            className="text-[11px] font-black leading-none border-b-2 px-0.5"
            style={{ borderColor: textColor }}
          >
            A
          </span>
          <input
            type="color"
            value={textColor}
            onChange={(e) => {
              setTextColor(e.target.value);
              handleColor('foreColor', e.target.value);
            }}
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
          />
        </label>

        <label
          title="Warna Sorotan (Highlight)"
          onMouseDown={saveSelection}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
        >
          <Highlighter className="w-3.5 h-3.5 text-slate-600" />
          <input
            type="color"
            value={highlightColor}
            onChange={(e) => {
              setHighlightColor(e.target.value);
              handleColor('hiliteColor', e.target.value);
            }}
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
          />
        </label>

        <span className="w-px h-5 bg-slate-200 mx-0.5" />

        {/* Alignment */}
        <button
          type="button"
          title="Rata Kiri"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('justifyLeft')}
          className={btnCls(active.justifyLeft)}
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Tengah"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('justifyCenter')}
          className={btnCls(active.justifyCenter)}
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Kanan"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('justifyRight')}
          className={btnCls(active.justifyRight)}
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Rata Kiri-Kanan (Justify)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('justifyFull')}
          className={btnCls(active.justifyFull)}
        >
          <AlignJustify className="w-3.5 h-3.5" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-0.5" />

        {/* List, Link & Clear Formatting */}
        <button
          type="button"
          title="Daftar Poin (Bullet)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('insertUnorderedList')}
          className={btnCls(active.insertUnorderedList)}
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Daftar Bernomor"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('insertOrderedList')}
          className={btnCls(active.insertOrderedList)}
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Sisipkan Tautan"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleInsertLink}
          className={btnCls(false)}
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Hapus Format Teks"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('removeFormat')}
          className={btnCls(false)}
        >
          <RemoveFormatting className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Area Dokumen */}
      <div className="bg-slate-100/70 p-3">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emitChange}
          onKeyUp={updateToolbarState}
          onMouseUp={updateToolbarState}
          onBlur={saveSelection}
          style={{ fontFamily: FONT_FAMILIES[0].value, fontSize: '14px' }}
          className={`min-h-[220px] max-h-[360px] overflow-y-auto bg-white border border-slate-200 rounded-lg p-5 shadow-inner outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none ${RICH_CONTENT_CLASSES}`}
        />
      </div>
    </div>
  );
}

export default function TipsArtikel() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // 1. State Data Tips & Artikel dari Database
  const [artikelData, setArtikelData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Checkbox State
  const [selectedItems, setSelectedItems] = useState([]);

  // 2. Filter, Sort & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sortOrder, setSortOrder] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // 3. Modal States
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedArtikel, setSelectedArtikel] = useState(null);
  const [editorKey, setEditorKey] = useState(0);

  // 4. Form & Foto CRUD States
  const getTodayStr = () => new Date().toISOString().split('T')[0];

  const getEmptyForm = () => ({
    id_artikel: null,
    judul: '',
    kategori: 'CV & Resume',
    ringkasan: '',
    isi_artikel: '',
    gambar: '',
    penulis: '',
    waktu_baca: '4 menit baca',
    tanggal_posting: getTodayStr(),
    status: 'Published'
  });

  const [formData, setFormData] = useState(getEmptyForm);
  const [gambarMode, setGambarMode] = useState('upload'); // 'upload' | 'url'
  const [gambarFile, setGambarFile] = useState(null);
  const [gambarPreview, setGambarPreview] = useState('');
  const [hapusGambar, setHapusGambar] = useState(false);
  const [detailImgError, setDetailImgError] = useState(false);
  const fileInputRef = useRef(null);

  // Buat object URL untuk preview foto upload baru & bersihkan agar tidak bocor memori
  useEffect(() => {
    if (!gambarFile) {
      setGambarPreview('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(gambarFile);
    setGambarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [gambarFile]);

  // Ambil data artikel dari MySQL
  const fetchArtikel = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}: Gagal memuat data artikel`);
      const data = await response.json();
      setArtikelData(Array.isArray(data) ? data : data.data ?? []);
    } catch (error) {
      console.error('Error fetchArtikel:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArtikel();
  }, []);

  // 5. Computed Stats Cards
  const totalArtikel = artikelData.length;
  const totalPublished = artikelData.filter((d) => d?.status === 'Published').length;
  const totalReview = artikelData.filter((d) => d?.status !== 'Published').length;
  const totalPembaca = artikelData.reduce((acc, item) => acc + Number(item?.pembaca || 0), 0);

  // 6. Computed Filters, Sorting & Pagination
  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = artikelData.filter((item) => {
      if (!item) return false;
      const matchSearch =
        !query ||
        (item.judul || '').toLowerCase().includes(query) ||
        (item.penulis || '').toLowerCase().includes(query) ||
        (item.kategori || '').toLowerCase().includes(query) ||
        (item.ringkasan || '').toLowerCase().includes(query);

      const matchKategori = kategoriFilter === 'Semua' ? true : item.kategori === kategoriFilter;
      const matchStatus = statusFilter === 'Semua' ? true : item.status === statusFilter;

      return matchSearch && matchKategori && matchStatus;
    });

    if (sortOrder === 'terbaru') {
      return [...filtered].sort((a, b) =>
        String(b.tanggal_posting || '').localeCompare(String(a.tanggal_posting || ''))
      );
    }
    if (sortOrder === 'terlama') {
      return [...filtered].sort((a, b) =>
        String(a.tanggal_posting || '').localeCompare(String(b.tanggal_posting || ''))
      );
    }
    if (sortOrder === 'judul') {
      return [...filtered].sort((a, b) =>
        String(a.judul || '').localeCompare(String(b.judul || ''))
      );
    }
    return filtered;
  }, [artikelData, searchQuery, kategoriFilter, statusFilter, sortOrder]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  // --- HELPERS ---
  const formatTanggalIndo = (dateStr) => {
    if (!dateStr) return '-';
    const bulan = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const clean = String(dateStr).slice(0, 10);
    const [year, month, day] = clean.split('-');
    if (!year || !month || !day) return dateStr;
    return `${parseInt(day, 10)} ${bulan[parseInt(month, 10) - 1]} ${year}`;
  };

  const getKategoriStyle = (kategori) => {
    const styles = {
      'CV & Resume': {
        badge: 'bg-blue-50 text-blue-600 border-blue-200',
        box: 'bg-blue-50 text-blue-600 border-blue-100',
        short: 'CV'
      },
      'Interview': {
        badge: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        box: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        short: 'INT'
      },
      'Dunia Kerja': {
        badge: 'bg-amber-50 text-amber-600 border-amber-200',
        box: 'bg-amber-50 text-amber-600 border-amber-100',
        short: 'KERJA'
      },
      'Personal Branding': {
        badge: 'bg-purple-50 text-purple-600 border-purple-200',
        box: 'bg-purple-50 text-purple-600 border-purple-100',
        short: 'PBL'
      },
      'Soft Skills': {
        badge: 'bg-indigo-50 text-indigo-600 border-indigo-200',
        box: 'bg-indigo-50 text-indigo-600 border-indigo-100',
        short: 'SOFT'
      },
      'Magang': {
        badge: 'bg-rose-50 text-rose-600 border-rose-200',
        box: 'bg-rose-50 text-rose-600 border-rose-100',
        short: 'MAGANG'
      }
    };
    return styles[kategori] || {
      badge: 'bg-slate-100 text-slate-600 border-slate-200',
      box: 'bg-slate-100 text-slate-600 border-slate-200',
      short: 'ART'
    };
  };

  const getStatusBadge = (status) => {
    if (status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-600 border border-emerald-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          Published
        </span>
      );
    }
    if (status === 'Review') {
      return (
        <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          Review
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-500 border border-slate-200 font-bold text-[10px] px-2.5 py-0.5 rounded-full tracking-wide">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
        Draft
      </span>
    );
  };

  // --- HANDLERS (Checkbox) ---
  const handleSelect = (id) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter((item) => item !== id));
    } else {
      setSelectedItems([...selectedItems, id]);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(paginatedData.map((item) => item.id_artikel));
    } else {
      setSelectedItems([]);
    }
  };

  // --- HANDLERS (CRUD Foto) ---
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      alert('Format foto harus JPG, JPEG, PNG, WEBP, atau GIF.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }

    setGambarFile(file);
    setHapusGambar(false);
  };

  const handleRemoveFormFoto = () => {
    setGambarFile(null);
    setHapusGambar(true);
    setFormData((prev) => ({ ...prev, gambar: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteDetailFoto = async (item) => {
    if (!item?.gambar) return;
    if (!window.confirm(`Hapus foto sampul dari artikel "${item.judul}"?`)) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/${item.id_artikel}/gambar`, {
        method: 'DELETE'
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(result.message || `Gagal menghapus foto (HTTP ${res.status})`);
        return;
      }

      const updated = result.data || { ...item, gambar: null };
      setArtikelData((prev) =>
        prev.map((row) => (row.id_artikel === item.id_artikel ? updated : row))
      );
      setSelectedArtikel(updated);
      setDetailImgError(false);
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend (${API_URL}).`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- HANDLERS (CRUD Modals) ---
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setFormData(getEmptyForm());
    setGambarFile(null);
    setHapusGambar(false);
    setGambarMode('upload');
    setEditorKey((k) => k + 1);
    setIsAddEditOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setIsEditMode(true);
    setFormData({
      id_artikel: item.id_artikel,
      judul: item.judul || '',
      kategori: item.kategori || 'CV & Resume',
      ringkasan: item.ringkasan || '',
      isi_artikel: item.isi_artikel || '',
      gambar: item.gambar || '',
      penulis: item.penulis || '',
      waktu_baca: item.waktu_baca || '4 menit baca',
      tanggal_posting: item.tanggal_posting
        ? String(item.tanggal_posting).slice(0, 10)
        : getTodayStr(),
      status: item.status || 'Published',
    });
    setGambarFile(null);
    setHapusGambar(false);
    const isExternalUrl = /^https?:\/\//i.test(String(item.gambar || '').trim());
    setGambarMode(isExternalUrl ? 'url' : 'upload');
    setEditorKey((k) => k + 1);
    setIsAddEditOpen(true);
  };

  const handleOpenDetailModal = (item) => {
    setSelectedArtikel(item);
    setDetailImgError(false);
    setIsDetailOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    setSelectedArtikel(item);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'gambar' && value.trim()) {
      setHapusGambar(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    if (!stripHtml(formData.isi_artikel)) {
      alert('Isi lengkap artikel wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    const fd = new FormData();
    fd.append('judul', formData.judul.trim());
    fd.append('kategori', formData.kategori);
    fd.append('ringkasan', formData.ringkasan.trim());
    fd.append('isi_artikel', formData.isi_artikel.trim());
    fd.append('penulis', formData.penulis.trim());
    fd.append('waktu_baca', formData.waktu_baca.trim() || '4 menit baca');
    fd.append(
      'tanggal_posting',
      String(formData.tanggal_posting || getTodayStr()).slice(0, 10)
    );
    fd.append('status', formData.status || 'Published');

    if (gambarFile) {
      fd.append('gambar_file', gambarFile);
    } else if (hapusGambar) {
      fd.append('hapus_gambar', 'true');
    } else {
      fd.append('gambar', formData.gambar.trim());
    }

    try {
      const url = isEditMode ? `${API_URL}/${formData.id_artikel}` : API_URL;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        body: fd
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        alert(
          result.error ||
            result.message ||
            `Gagal menyimpan artikel (HTTP ${response.status})`
        );
        return;
      }

      if (result.data) {
        if (isEditMode) {
          setArtikelData((prev) =>
            prev.map((item) =>
              item.id_artikel === formData.id_artikel ? result.data : item
            )
          );
        } else {
          setArtikelData((prev) => [result.data, ...prev]);
        }
      } else {
        await fetchArtikel();
      }

      setGambarFile(null);
      setHapusGambar(false);
      setIsAddEditOpen(false);
    } catch (error) {
      alert(
        `Terjadi kesalahan koneksi ke server backend (${API_URL}). Pastikan Express berjalan dan route sudah benar.`
      );
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedArtikel) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/${selectedArtikel.id_artikel}`, {
        method: 'DELETE',
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        alert(
          result.error ||
            result.message ||
            `Gagal menghapus artikel (HTTP ${response.status})`
        );
        return;
      }

      setArtikelData((prev) =>
        prev.filter((item) => item.id_artikel !== selectedArtikel.id_artikel)
      );
      setSelectedItems((prev) =>
        prev.filter((id) => id !== selectedArtikel.id_artikel)
      );
      setIsDeleteOpen(false);
      setSelectedArtikel(null);
    } catch (error) {
      alert(`Terjadi kesalahan koneksi ke server backend (${API_URL}).`);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sumber gambar preview aktif di modal Add/Edit
  const activeModalPreview = gambarPreview || (!hapusGambar ? getImageUrl(formData.gambar) : '');

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        <main className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-y-auto h-full w-full">
          {/* Header Info & Tombol Action */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <p className="text-[10px] md:text-xs font-semibold text-slate-400">
                CDC Polibatam / Informasi &amp; Edukasi /{' '}
                <span className="text-blue-600">Tips &amp; Artikel</span>
              </p>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                Daftar Tips Karier &amp; Artikel Edukasi
              </h1>
              <p className="text-[11px] md:text-xs text-slate-500">
                Kelola panduan karier, tips wawancara, persiapan magang industri, dan publikasi wawasan untuk mahasiswa Polibatam.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="w-full sm:w-auto justify-center bg-[#1b439c] hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Artikel Baru</span>
            </button>
          </div>

          {/* Ringkasan Kartu Indikator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL ARTIKEL
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalArtikel}{' '}
                  <span className="text-xs font-normal text-slate-500">Konten</span>
                </p>
                <p className="text-[10px] font-semibold text-blue-600 mt-1.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Tersinkronisasi dengan portal publik
                </p>
              </div>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  STATUS PUBLIKASI
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalPublished}{' '}
                  <span className="text-xs font-normal text-slate-500">Aktif</span>
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 mt-1.5">
                  Siap diakses mahasiswa
                </p>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  DRAF &amp; REVIEW
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalReview}{' '}
                  <span className="text-xs font-normal text-slate-500">Artikel</span>
                </p>
                <p className="text-[10px] font-semibold text-amber-600 mt-1.5">
                  Perlu tinjauan tim kurasi
                </p>
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase">
                  TOTAL PEMBACA
                </p>
                <p className="text-xl md:text-2xl font-black text-slate-900 mt-1">
                  {totalPembaca.toLocaleString('id-ID')}
                </p>
                <p className="text-[10px] font-medium text-slate-400 mt-1.5">
                  Interaksi mahasiswa &amp; alumni
                </p>
              </div>
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
                <Eye className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari judul artikel, penulis, atau topik..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-2 w-full md:w-auto">
              <select
                value={kategoriFilter}
                onChange={(e) => {
                  setKategoriFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_OPTIONS.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Published">Published</option>
                <option value="Review">Review</option>
                <option value="Draft">Draft</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-slate-50 border border-slate-100 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="default">Urutan Default</option>
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
                <option value="judul">Judul (A - Z)</option>
              </select>
            </div>
          </div>

          {/* Tabel Daftar Tips & Artikel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-slate-500 font-semibold px-4 gap-2 sm:gap-0">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={
                    paginatedData.length > 0 &&
                    selectedItems.length === paginatedData.length
                  }
                  onChange={handleSelectAll}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Pilih Semua Halaman Ini ({selectedItems.length} terpilih)</span>
              </label>
              <span>
                Menampilkan {paginatedData.length} dari {filteredData.length} artikel
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[750px]">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="p-4 w-10"></th>
                    <th className="p-4 w-[38%]">ARTIKEL &amp; TOPIK</th>
                    <th className="p-4 w-[16%]">KATEGORI</th>
                    <th className="p-4 w-[20%]">PENULIS &amp; TANGGAL</th>
                    <th className="p-4 text-center">STATUS</th>
                    <th className="p-4 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {isLoading ? (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Memuat data artikel dari database...
                      </td>
                    </tr>
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((item) => {
                      const katStyle = getKategoriStyle(item.kategori);
                      return (
                        <tr
                          key={item.id_artikel}
                          className="hover:bg-slate-50/85 transition-colors"
                        >
                          <td className="p-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(item.id_artikel)}
                              onChange={() => handleSelect(item.id_artikel)}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-3">
                              <ArtikelThumbnail
                                gambar={item.gambar}
                                alt={item.judul}
                                katStyle={katStyle}
                              />
                              <div>
                                <p className="font-bold text-slate-900 text-xs md:text-sm leading-snug">
                                  {item.judul}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                                  <BookOpen className="w-3 h-3" /> {item.waktu_baca} •{' '}
                                  {Number(item.pembaca || 0).toLocaleString('id-ID')} pembaca
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-block border font-bold text-[10px] px-2.5 py-1 rounded-lg ${katStyle.badge}`}
                            >
                              {item.kategori}
                            </span>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-slate-800">{item.penulis}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {formatTanggalIndo(item.tanggal_posting)}
                            </p>
                          </td>
                          <td className="p-4 text-center">
                            {getStatusBadge(item.status)}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center space-x-1">
                              <button
                                type="button"
                                title="Lihat Detail Artikel"
                                onClick={() => handleOpenDetailModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Edit Artikel"
                                onClick={() => handleOpenEditModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Hapus Artikel"
                                onClick={() => handleOpenDeleteModal(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-400">
                        Belum ada tips atau artikel di database. Klik &ldquo;Tambah Artikel Baru&rdquo; untuk mengisi konten.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <p>
                Menampilkan{' '}
                <span className="font-bold text-slate-800">
                  {filteredData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
                  {Math.min(currentPage * itemsPerPage, filteredData.length)}
                </span>{' '}
                dari <span className="font-bold text-slate-800">{filteredData.length}</span>{' '}
                artikel edukasi
              </p>

              <div className="flex items-center space-x-2">
                <span>Baris per halaman:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-slate-100 border-none rounded-lg px-2 py-1 font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>

                <div className="flex items-center space-x-1 pl-4">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-slate-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== 1. MODAL TAMBAH / EDIT ARTIKEL ==================== */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-base md:text-lg font-black text-slate-900">
                  {isEditMode ? 'Edit Tips & Artikel' : 'Tambah Artikel Baru'}
                </h3>
                <p className="text-[11px] md:text-xs text-slate-500">
                  {isEditMode
                    ? `ID Artikel: #${formData.id_artikel}`
                    : 'Publikasikan panduan karier atau tips baru ke portal CDC Polibatam'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-4 md:p-6 overflow-y-auto space-y-4 flex-1 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Judul Artikel <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="judul"
                    required
                    placeholder="Contoh: Panduan Lengkap Menyusun CV Berstandar ATS"
                    value={formData.judul}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori Topik <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="kategori"
                    required
                    value={formData.kategori}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    {KATEGORI_OPTIONS.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Publikasi <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="status"
                    required
                    value={formData.status}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option value="Published">Published</option>
                    <option value="Review">Review</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Penulis / Kontributor <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="penulis"
                    required
                    placeholder="Contoh: Tim Karir Polibatam"
                    value={formData.penulis}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimasi Waktu Baca <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="waktu_baca"
                    required
                    placeholder="Contoh: 4 menit baca"
                    value={formData.waktu_baca}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Posting <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="tanggal_posting"
                    required
                    value={formData.tanggal_posting}
                    onChange={handleFormChange}
                    className="w-full md:w-1/2 px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* CRUD FOTO SAMPUL */}
                <div className="md:col-span-2 space-y-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-blue-600" />
                      <span>Foto Sampul Artikel</span>
                    </label>
                    <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setGambarMode('upload')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          gambarMode === 'upload'
                            ? 'bg-[#1b439c] text-white'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Upload className="w-3 h-3" /> Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setGambarMode('url')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          gambarMode === 'url'
                            ? 'bg-[#1b439c] text-white'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Link2 className="w-3 h-3" /> Link URL
                      </button>
                    </div>
                  </div>

                  {gambarMode === 'upload' ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 border border-dashed border-blue-300 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>
                          {gambarFile
                            ? 'Ganti File Foto'
                            : activeModalPreview
                            ? 'Ganti Foto Sampul'
                            : 'Pilih Foto dari Perangkat'}
                        </span>
                      </button>
                      <span className="text-[11px] text-slate-500">
                        {gambarFile
                          ? `Terpilih: ${gambarFile.name} (${(gambarFile.size / 1024).toFixed(0)} KB)`
                          : 'Format: JPG, PNG, WEBP, GIF (Maks. 5 MB)'}
                      </span>
                    </div>
                  ) : (
                    <input
                      type="text"
                      name="gambar"
                      placeholder="Tempel URL foto (contoh: https://...)"
                      value={formData.gambar}
                      onChange={(e) => {
                        setGambarFile(null);
                        handleFormChange(e);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}

                  {activeModalPreview && (
                    <div className="relative inline-block mt-1">
                      <img
                        src={activeModalPreview}
                        alt="Pratinjau Sampul"
                        className="h-36 w-auto max-w-full rounded-xl border border-slate-200 object-cover bg-white shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveFormFoto}
                        title="Hapus Foto"
                        className="mt-2 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Foto</span>
                      </button>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {gambarFile
                          ? 'Foto baru siap diunggah saat disimpan.'
                          : 'Foto saat ini akan dipertahankan jika tidak diganti.'}
                      </p>
                    </div>
                  )}

                  {hapusGambar && !activeModalPreview && (
                    <p className="text-[11px] text-amber-700 font-semibold">
                      Foto akan dihapus dari server dan database saat perubahan disimpan.
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Ringkasan Singkat (Tampil di Kartu) <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="ringkasan"
                    rows="2"
                    required
                    placeholder="Tuliskan deskripsi singkat isi artikel maksimal 2-3 kalimat..."
                    value={formData.ringkasan}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* EDITOR ISI ARTIKEL GAYA WORD / DOCS */}
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Isi Lengkap Artikel <span className="text-red-500">*</span>
                  </label>
                  <RichTextEditor
                    key={editorKey}
                    value={formData.isi_artikel}
                    onChange={(html) =>
                      setFormData((prev) => ({ ...prev, isi_artikel: html }))
                    }
                    placeholder="Tuliskan isi lengkap artikel di sini. Blok teks lalu gunakan toolbar di atas untuk ubah font, ukuran, tebal, miring, warna, atau daftar..."
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddEditOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 disabled:opacity-60 text-white font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
                >
                  {isSubmitting
                    ? 'Menyimpan...'
                    : isEditMode
                    ? 'Simpan Perubahan'
                    : 'Publikasikan Artikel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 2. MODAL DETAIL ARTIKEL ==================== */}
      {isDetailOpen && selectedArtikel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start gap-3 bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`border font-bold text-[10px] px-2 py-0.5 rounded-md ${
                      getKategoriStyle(selectedArtikel.kategori).badge
                    }`}
                  >
                    {selectedArtikel.kategori}
                  </span>
                  {getStatusBadge(selectedArtikel.status)}
                </div>
                <h3 className="text-sm md:text-base font-black text-slate-900 leading-snug">
                  {selectedArtikel.judul}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 md:p-6 space-y-4 text-xs text-slate-700 max-h-[72vh] overflow-y-auto">
              {/* Preview Foto Sampul + Aksi Hapus Foto Langsung */}
              {selectedArtikel.gambar && !detailImgError && (
                <div className="space-y-2">
                  <img
                    src={getImageUrl(selectedArtikel.gambar)}
                    alt={selectedArtikel.judul}
                    onError={() => setDetailImgError(true)}
                    className="w-full max-h-60 object-cover rounded-xl border border-slate-200 bg-slate-100"
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-mono truncate">{selectedArtikel.gambar}</span>
                    </span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleDeleteDetailFoto(selectedArtikel)}
                      className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-60 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus Foto</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Penulis</span>
                    <span className="font-bold text-slate-800">{selectedArtikel.penulis}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Tanggal Posting</span>
                    <span className="font-bold text-slate-800">
                      {formatTanggalIndo(selectedArtikel.tanggal_posting)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Durasi Baca</span>
                    <span className="font-bold text-slate-800">{selectedArtikel.waktu_baca}</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1">Ringkasan Artikel</p>
                <p className="text-slate-600 leading-relaxed bg-blue-50/40 p-3 rounded-xl border border-blue-100/60">
                  {selectedArtikel.ringkasan}
                </p>
              </div>

              <div>
                <p className="font-bold text-slate-900 mb-1.5">Isi Lengkap Konten</p>
                <div
                  className={`p-4 bg-white border border-slate-200 rounded-xl text-sm ${RICH_CONTENT_CLASSES}`}
                  dangerouslySetInnerHTML={{
                    __html: sanitizeArticleHtml(selectedArtikel.isi_artikel)
                  }}
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEditModal(selectedArtikel);
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Artikel</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2 bg-[#1b439c] hover:bg-blue-800 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. MODAL HAPUS ARTIKEL ==================== */}
      {isDeleteOpen && selectedArtikel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1">
              Hapus Tips &amp; Artikel?
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Apakah Anda yakin ingin menghapus artikel{' '}
              <strong className="text-slate-800">{selectedArtikel.judul}</strong>? Artikel beserta file fotonya akan dihapus permanen.
            </p>

            <div className="flex items-center space-x-3 justify-center">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 w-full transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 w-full transition-colors shadow-sm cursor-pointer"
              >
                {isSubmitting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}