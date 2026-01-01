import React, { useRef } from 'react';
import { downloadFile, readFile } from '../utils';

interface FileInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export const FileInput: React.FC<FileInputProps> = ({ 
  label, value, onChange, placeholder 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const content = await readFile(file);
        onChange(content.trim());
      } catch (err) {
        alert("Lỗi đọc file");
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExport = () => {
    if (!value) return alert("Không có nội dung");
    downloadFile(`${label.replace(/\s/g, '_')}.txt`, value, 'text');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="block text-sm font-medium text-slate-300">{label}</label>
        <div className="flex gap-1 opacity-70 hover:opacity-100 transition-opacity">
            <button onClick={() => fileInputRef.current?.click()} title="Nhập .txt" className="p-1 hover:text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </button>
            <button onClick={handleExport} title="Xuất .txt" className="p-1 hover:text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
        </div>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200 focus:ring-indigo-500 placeholder-slate-600"
        placeholder={placeholder}
      />
      <input type="file" ref={fileInputRef} onChange={handleImport} accept=".txt" className="hidden" />
    </div>
  );
};