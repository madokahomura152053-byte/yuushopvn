import React, { useState, useEffect, useRef } from 'react';
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  List, ListOrdered, Link2, Image, Table, Minus, 
  Eraser, Palette, Undo2, Redo2, Code, Eye, 
  HelpCircle, ChevronDown, Check, Heading1, Heading2, Heading3
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (newValue: string) => void;
  placeholder?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ 
  value, 
  onChange, 
  placeholder = "Bắt đầu soạn thảo bài viết phong cách Word..." 
}) => {
  const [editorMode, setEditorMode] = useState<'visual' | 'code'>('visual');
  const editorRef = useRef<HTMLDivElement>(null);

  // States for custom formatting dialogs
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');

  const [showImageDialog, setShowImageDialog] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');

  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showBgColorPicker, setShowBgColorPicker] = useState(false);

  const [showTableDialog, setShowTableDialog] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Color preset palettes
  const textColors = [
    '#000000', '#334155', '#4b5563', '#6b7280', '#9ca3af', // Blacks/Grays
    '#dc2626', '#ea580c', '#eab308', '#16a34a', '#2563eb', // Primary
    '#4f46e5', '#7c3aed', '#c026d3', '#db2777', '#0891b2'  // Rich shades
  ];

  const bgColors = [
    '#ffffff', '#f1f5f9', '#fee2e2', '#ffedd5', '#fef9c3', // Light presets
    '#dcfce7', '#dbeafe', '#e0e7ff', '#f3e8ff', '#fae8ff',
    '#ebf8ff', '#f0fdf4', '#fff5f5', '#fffaf0', '#f0f9ff'
  ];

  // Load content into contentEditable ONLY if it's different (handles external load without resetting cursor)
  useEffect(() => {
    if (editorMode === 'visual' && editorRef.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '<p><br></p>';
      }
    }
  }, [value, editorMode]);

  // Execute standard text edits
  const execCmd = (command: string, arg: string = '') => {
    if (editorMode !== 'visual') return;
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand(command, false, arg);
      onChange(editorRef.current.innerHTML);
    }
  };

  // Keep track of editing keys typed
  const handleEditableInput = (e: React.FormEvent<HTMLDivElement>) => {
    onChange(e.currentTarget.innerHTML);
  };

  // Handle formatting block (eg. <p>, <h1>, <h2>, <h3>, <blockquote>)
  const handleBlockFormat = (format: string) => {
    execCmd('formatBlock', format);
  };

  // Custom link inserter with validation
  const insertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl) return;

    if (editorRef.current) {
      editorRef.current.focus();
      // Restore or create link
      if (window.getSelection()?.toString() === '') {
        // Insert custom link HTML
        const linkHTML = `<a href="${linkUrl}" target="_blank" class="text-indigo-600 hover:underline font-semibold">${linkText || linkUrl}</a>`;
        document.execCommand('insertHTML', false, linkHTML);
      } else {
        document.execCommand('createLink', false, linkUrl);
      }
      onChange(editorRef.current.innerHTML);
    }

    setLinkUrl('');
    setLinkText('');
    setShowLinkDialog(false);
  };

  // Custom image inserter
  const insertImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return;

    const imgHtml = `<img src="${imageUrl}" alt="${imageAlt || 'Hình ảnh'}" class="w-full max-w-2xl mx-auto my-6 rounded-2xl shadow-md border border-slate-100 object-cover" />`;
    
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand('insertHTML', false, imgHtml);
      onChange(editorRef.current.innerHTML);
    }

    setImageUrl('');
    setImageAlt('');
    setShowImageDialog(false);
  };

  // Multi-column beautiful Table builder
  const insertTable = (e: React.FormEvent) => {
    e.preventDefault();
    let tableHtml = `<table class="min-w-full my-6 border-collapse border border-slate-300 text-sm"><thead><tr class="bg-slate-100">`;
    for (let c = 0; c < tableCols; c++) {
      tableHtml += `<th class="border border-slate-300 px-4 py-2 font-bold text-slate-800">Cột ${c + 1}</th>`;
    }
    tableHtml += `</tr></thead><tbody>`;
    for (let r = 0; r < tableRows; r++) {
      tableHtml += `<tr>`;
      for (let c = 0; c < tableCols; c++) {
        tableHtml += `<td class="border border-slate-300 px-4 py-2 text-slate-600">Dòng ${r + 1}, Ô ${c + 1}</td>`;
      }
      tableHtml += `</tr>`;
    }
    tableHtml += `</tbody></table><p><br></p>`;

    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand('insertHTML', false, tableHtml);
      onChange(editorRef.current.innerHTML);
    }
    setShowTableDialog(false);
  };

  // Text count helper
  const getStats = () => {
    const plainText = value ? value.replace(/<[^>]*>/g, '').trim() : '';
    const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
    const chars = plainText.length;
    return { words, chars };
  };

  const stats = getStats();

  return (
    <div className="border border-slate-200 rounded-3xl overflow-hidden shadow-sm bg-white flex flex-col min-h-[550px] relative">
      {/* Editor Main Head Tab bar */}
      <div className="flex flex-wrap justify-between items-center bg-slate-50 px-4 py-2.5 border-b border-slate-200 gap-2">
        <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setEditorMode('visual')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${editorMode === 'visual' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Eye size={14} />
            Soạn thảo trực quan (Word)
          </button>
          <button
            type="button"
            onClick={() => setEditorMode('code')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${editorMode === 'code' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Code size={14} />
            Mã nguồn HTML
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
          <span>Ký tự: <strong className="text-slate-600">{stats.chars}</strong></span>
          <span>Số từ: <strong className="text-slate-600">{stats.words}</strong></span>
        </div>
      </div>

      {/* WORD-STYLE FORMATTING TOOLBAR */}
      {editorMode === 'visual' && (
        <div className="flex flex-wrap items-center gap-1 p-2 bg-white border-b border-slate-100 shadow-xs relative z-20">
          
          {/* Format Block Selector */}
          <div className="relative group">
            <select
              onChange={(e) => handleBlockFormat(e.target.value)}
              defaultValue="<p>"
              className="text-xs font-medium text-slate-700 bg-slate-50 py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer appearance-none"
              title="Định dạng khối văn bản"
            >
              <option value="<p>">Văn bản thường</option>
              <option value="<h1>">Đầu đề lớn (H1)</option>
              <option value="<h2>">Đầu đề trung (H2)</option>
              <option value="<h3>">Đầu đề nhỏ (H3)</option>
              <option value="<blockquote>">Khối trích dẫn</option>
              <option value="<pre>">Khối mã code</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={12} />
          </div>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* Bold, Italic, Underline, Strike */}
          <button
            type="button"
            onClick={() => execCmd('bold')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="In đậm (Ctrl+B)"
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('italic')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="In nghiêng (Ctrl+I)"
          >
            <Italic size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('underline')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Gạch chân (Ctrl+U)"
          >
            <Underline size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('strikeThrough')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Gạch ngang"
          >
            <Strikethrough size={15} />
          </button>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* PALETTE / Text Color Custom */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowColorPicker(!showColorPicker);
                setShowBgColorPicker(false);
              }}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition flex items-center gap-0.5"
              title="Màu chữ"
            >
              <Palette size={15} />
              <div className="w-3 h-1 bg-red-600 rounded-full mt-2.5 absolute bottom-1 left-2.5" />
            </button>
            {showColorPicker && (
              <div className="absolute top-10 left-0 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 grid grid-cols-5 gap-1.5 z-50 w-44">
                {textColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      execCmd('foreColor', color);
                      setShowColorPicker(false);
                    }}
                    className="w-6 h-6 rounded-lg pointer border border-slate-200/50 hover:scale-110 active:scale-95 transition-all"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Text Background Color Highlighter */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowBgColorPicker(!showBgColorPicker);
                setShowColorPicker(false);
              }}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition flex items-center"
              title="Tô màu nền highlight"
            >
              <span className="font-bold text-xs bg-yellow-200 px-1 rounded text-slate-900 border border-slate-300">A</span>
            </button>
            {showBgColorPicker && (
              <div className="absolute top-10 left-0 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 grid grid-cols-5 gap-1.5 z-50 w-44">
                {bgColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      execCmd('hiliteColor', color);
                      setShowBgColorPicker(false);
                    }}
                    className="w-6 h-6 rounded-lg pointer border border-slate-200/50 hover:scale-110 active:scale-95 transition-all"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            )}
          </div>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* Alignment controls */}
          <button
            type="button"
            onClick={() => execCmd('justifyLeft')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Căn lề trái"
          >
            <AlignLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyCenter')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Căn lề giữa"
          >
            <AlignCenter size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyRight')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Căn lề phải"
          >
            <AlignRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyFull')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Căn đều hai bên"
          >
            <AlignJustify size={15} />
          </button>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* Lists */}
          <button
            type="button"
            onClick={() => execCmd('insertUnorderedList')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Danh sách không thứ tự"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('insertOrderedList')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Danh sách có thứ tự"
          >
            <ListOrdered size={15} />
          </button>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* Insert Hyperlink Link Dialog toggler */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowLinkDialog(!showLinkDialog);
                setShowImageDialog(false);
                setShowTableDialog(false);
              }}
              className={`p-1.5 rounded-lg transition ${showLinkDialog ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-100 text-slate-700'}`}
              title="Chèn liên kết đường dẫn"
            >
              <Link2 size={15} />
            </button>
            {showLinkDialog && (
              <form 
                onSubmit={insertLink}
                className="absolute top-10 left-0 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 z-50 w-72 space-y-3 border-t-2 border-t-indigo-600"
              >
                <div className="text-xs font-bold text-slate-700">Chèn liên kết URL</div>
                <input
                  required
                  type="url"
                  placeholder="https://example.com"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={linkUrl}
                  onChange={e => setLinkUrl(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Văn bản hiển thị (tùy chọn)"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={linkText}
                  onChange={e => setLinkText(e.target.value)}
                />
                <div className="flex justify-end gap-2 text-[11px] font-bold">
                  <button 
                    type="button" 
                    onClick={() => setShowLinkDialog(false)} 
                    className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg"
                  >
                    Đồng ý
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Insert Image Dialog toggler */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowImageDialog(!showImageDialog);
                setShowLinkDialog(false);
                setShowTableDialog(false);
              }}
              className={`p-1.5 rounded-lg transition ${showImageDialog ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-100 text-slate-700'}`}
              title="Chèn ảnh liên kết"
            >
              <Image size={15} />
            </button>
            {showImageDialog && (
              <form 
                onSubmit={insertImage}
                className="absolute top-10 left-0 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 z-50 w-72 space-y-3 border-t-2 border-t-indigo-600"
              >
                <div className="text-xs font-bold text-slate-700">Chèn ảnh trực tuyến</div>
                <input
                  required
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={imageUrl}
                  onChange={e => setImageUrl(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Mô tả ảnh (Alt)"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  value={imageAlt}
                  onChange={e => setImageAlt(e.target.value)}
                />
                <div className="flex justify-end gap-2 text-[11px] font-bold">
                  <button 
                    type="button" 
                    onClick={() => setShowImageDialog(false)} 
                    className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg"
                  >
                    Thêm ảnh
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Table Inserter */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowTableDialog(!showTableDialog);
                setShowLinkDialog(false);
                setShowImageDialog(false);
              }}
              className={`p-1.5 rounded-lg transition ${showTableDialog ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-100 text-slate-700'}`}
              title="Chèn bảng biểu"
            >
              <Table size={15} />
            </button>
            {showTableDialog && (
              <form 
                onSubmit={insertTable}
                className="absolute top-10 left-0 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 z-50 w-52 space-y-3 border-t-2 border-t-indigo-600"
              >
                <div className="text-xs font-bold text-slate-700">Chèn bảng biểu tùy chọn</div>
                <div className="flex gap-2 items-center text-xs text-slate-500">
                  <div className="flex-1">
                    <label className="block mb-0.5">Số dòng</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="w-full px-2 py-1 border rounded-lg"
                      value={tableRows}
                      onChange={e => setTableRows(parseInt(e.target.value) || 3)}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block mb-0.5">Số cột</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      className="w-full px-2 py-1 border rounded-lg"
                      value={tableCols}
                      onChange={e => setTableCols(parseInt(e.target.value) || 3)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 text-[11px] font-bold pb-1">
                  <button 
                    type="button" 
                    onClick={() => setShowTableDialog(false)} 
                    className="px-2.5 py-1 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className="px-3 py-1 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg"
                  >
                    Tạo bảng
                  </button>
                </div>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={() => execCmd('insertHorizontalRule')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Đường ranh giới ngang"
          >
            <Minus size={15} />
          </button>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          {/* Remove format / Clean */}
          <button
            type="button"
            onClick={() => execCmd('removeFormat')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition red-50 hover:text-red-600"
            title="Xóa toàn bộ định dạng chọn"
          >
            <Eraser size={15} />
          </button>

          {/* Undo/Redo */}
          <button
            type="button"
            onClick={() => execCmd('undo')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={() => execCmd('redo')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition"
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 size={15} />
          </button>
        </div>
      )}

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex flex-col relative w-full overflow-hidden bg-slate-50/20">
        {editorMode === 'visual' ? (
          <div 
            id="wysiwyg-workspace"
            ref={editorRef}
            contentEditable
            onInput={handleEditableInput}
            className="flex-1 w-full p-6 md:p-8 outline-none overflow-y-auto min-h-[450px] bg-white border-0 focus:ring-0 text-slate-800 leading-relaxed text-sm prose max-w-none"
            style={{ minHeight: '480px' }}
          />
        ) : (
          <div className="flex-1 w-full flex flex-col min-h-[480px]">
            {/* HTML Source Writer Field */}
            <textarea
              className="flex-1 w-full p-4 font-mono text-xs text-emerald-400 bg-slate-950 border-0 outline-none focus:ring-0 leading-relaxed resize-none min-h-[480px]"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="<!-- Soạn thảo hay xem cấu trúc mã HTML ở đây -->"
            />
          </div>
        )}
      </div>

      {/* User guide details block */}
      <div className="bg-slate-50 px-4 py-2 text-[11px] text-slate-400 border-t border-slate-200 flex justify-between items-center">
        <span className="flex items-center gap-1">
          <HelpCircle size={12} className="text-slate-400" />
          Mẹo: Chọn từ hoặc đoạn văn rồi nhấp tổ hợp phím hoặc định dạng để tạo bài viết đẹp hơn.
        </span>
        <span className="font-semibold text-slate-500">
          Chế độ {editorMode === 'visual' ? 'Soạn thảo trực quan' : 'Soạn thảo Code'}
        </span>
      </div>
    </div>
  );
};
