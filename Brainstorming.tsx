
import React, { useState, useRef } from 'react';
import { Button } from './Button';
import { FileTextarea } from './FileTextarea';
import { generateBrainstormWorldStream, generateBrainstormPlotStream } from '../services/geminiService';
import { StorySettings } from '../types';

interface BrainstormingProps {
  onCreateFromData: (data: Partial<StorySettings>) => void;
}

export const Brainstorming: React.FC<BrainstormingProps> = ({ onCreateFromData }) => {
  // Inputs Phase 1
  const [contextIdea, setContextIdea] = useState('');
  const [genre, setGenre] = useState('');
  const [referenceLink, setReferenceLink] = useState('');
  const [isR18, setIsR18] = useState(false); // 18+ Toggle State
  
  // Output Phase 1
  const [worldResult, setWorldResult] = useState('');
  const [isGenWorld, setIsGenWorld] = useState(false);

  // Input Phase 2
  const [plotIdea, setPlotIdea] = useState('');
  
  // Output Phase 2
  const [plotResult, setPlotResult] = useState('');
  const [isGenPlot, setIsGenPlot] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleGenWorld = async () => {
    if (!contextIdea.trim()) return alert("Vui lòng nhập ý tưởng thế giới.");
    
    setIsGenWorld(true);
    abortControllerRef.current = new AbortController();
    let text = "";

    try {
      const stream = generateBrainstormWorldStream(contextIdea, genre, referenceLink, isR18, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        text += chunk;
        setWorldResult(text);
      }
    } catch (e) { console.error(e); }
    finally { setIsGenWorld(false); }
  };

  const handleGenPlot = async () => {
    if (!worldResult.trim()) return alert("Cần có Bối cảnh thế giới trước (Hãy tạo ở bước trên).");
    if (!plotIdea.trim()) return alert("Vui lòng nhập ý tưởng cốt truyện.");

    setIsGenPlot(true);
    abortControllerRef.current = new AbortController();
    let text = "";

    try {
      const stream = generateBrainstormPlotStream(worldResult, plotIdea, isR18, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        text += chunk;
        setPlotResult(text);
      }
    } catch (e) { console.error(e); }
    finally { setIsGenPlot(false); }
  };

  const handleExport = () => {
    if (!worldResult && !plotResult) return alert("Chưa có nội dung gì để xuất.");
    onCreateFromData({
        genre: genre,
        contextIdea: contextIdea,
        worldSetting: worldResult,
        idea: plotIdea, 
        outline: plotResult,
        isR18: isR18
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Đã sao chép vào bộ nhớ tạm!");
  };

  const stopAI = () => {
    abortControllerRef.current?.abort();
    setIsGenWorld(false);
    setIsGenPlot(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-10">
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-indigo-400 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h5"/><path d="M17 12h5"/><path d="M12 2v5"/><path d="M12 17v5"/><path d="m4.93 4.93 3.54 3.54"/><path d="m15.54 15.54 3.54 3.54"/><path d="m19.07 4.93-3.54 3.54"/><path d="m8.46 15.54-3.54 3.54"/></svg>
                    Brainstorming Studio
                </h2>
                
                {/* 18+ Toggle */}
                <label className={`flex items-center gap-2 cursor-pointer border px-3 py-1.5 rounded-lg transition-all ${isR18 ? 'bg-red-900/30 border-red-500/50 hover:bg-red-900/50' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
                    <div className="relative">
                        <input
                            type="checkbox"
                            checked={isR18}
                            onChange={(e) => setIsR18(e.target.checked)}
                            className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-red-600"></div>
                    </div>
                    <span className={`font-bold text-xs ${isR18 ? 'text-red-400' : 'text-slate-400'}`}>Chế độ 18+</span>
                </label>
            </div>
            
            <p className="text-slate-400 mb-6 border-b border-slate-700 pb-4">
                Sử dụng AI có khả năng suy luận (Thinking) để xây dựng thế giới và cốt truyện logic nhất dựa trên link tham khảo hoặc ý tưởng của bạn.
            </p>

            {/* PHASE 1: WORLD */}
            <div className="space-y-4 border-l-4 border-indigo-500 pl-4 mb-8">
                <h3 className="text-lg font-bold text-white uppercase flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">1</span>
                    Xây dựng Thế giới
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">Thể loại</label>
                        <input 
                            value={genre} onChange={(e) => setGenre(e.target.value)} 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 focus:ring-1 focus:ring-indigo-500"
                            placeholder="Tiên hiệp, Cyberpunk..."
                        />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">Link tham khảo (Cung cấp để AI đọc)</label>
                        <input 
                            value={referenceLink} onChange={(e) => setReferenceLink(e.target.value)} 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-slate-200 focus:ring-1 focus:ring-indigo-500"
                            placeholder="VD: https://genshin-impact.fandom.com/wiki/Liyue"
                        />
                     </div>
                </div>
                
                <FileTextarea 
                    label="Ý tưởng Thế giới (Sơ khai)"
                    value={contextIdea}
                    onChange={setContextIdea}
                    placeholder="VD: Thế giới trong lòng đất, nơi ánh sáng là tiền tệ..."
                    rows={3}
                />

                <div className="flex gap-2">
                    <Button onClick={handleGenWorld} isLoading={isGenWorld} disabled={isGenWorld} className="flex-1">
                        {isGenWorld ? "AI đang nghiên cứu & xây dựng..." : "Tạo Thế Giới Mới"}
                    </Button>
                    {isGenWorld && <Button variant="danger" onClick={stopAI}>Dừng</Button>}
                </div>

                {worldResult && (
                    <div className="mt-4 animate-fade-in-up relative group">
                        <div className="flex justify-between items-center mb-1">
                             <label className="block text-sm font-medium text-emerald-400">Kết quả: Bối cảnh Thế giới (Có thể sửa)</label>
                             <button onClick={() => copyToClipboard(worldResult)} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 bg-slate-700 px-2 py-1 rounded">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg> Copy
                             </button>
                        </div>
                        <textarea 
                            value={worldResult}
                            onChange={(e) => setWorldResult(e.target.value)}
                            className="w-full bg-slate-900/80 border border-emerald-500/30 rounded p-3 text-slate-300 h-64 resize-y focus:ring-1 focus:ring-emerald-500 outline-none scrollbar-thin scrollbar-thumb-emerald-900"
                            placeholder="Kết quả thế giới hiện ở đây..."
                        />
                    </div>
                )}
            </div>

            {/* PHASE 2: PLOT */}
            <div className="space-y-4 border-l-4 border-purple-500 pl-4">
                <h3 className="text-lg font-bold text-white uppercase flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-xs">2</span>
                    Xây dựng Cốt truyện
                </h3>
                
                <FileTextarea 
                    label="Ý tưởng Cốt truyện"
                    value={plotIdea}
                    onChange={setPlotIdea}
                    placeholder="VD: Một kẻ nghèo khổ vô tình nhặt được thánh vật, bị truy sát..."
                    rows={3}
                />

                <div className="flex gap-2">
                    <Button onClick={handleGenPlot} isLoading={isGenPlot} disabled={isGenPlot} variant="secondary" className="flex-1">
                        {isGenPlot ? "AI đang suy luận logic cốt truyện..." : "Tạo Cốt Truyện Chi Tiết"}
                    </Button>
                    {isGenPlot && <Button variant="danger" onClick={stopAI}>Dừng</Button>}
                </div>

                 {plotResult && (
                    <div className="mt-4 animate-fade-in-up relative">
                        <div className="flex justify-between items-center mb-1">
                             <label className="block text-sm font-medium text-purple-400">Kết quả: Cốt truyện Chi tiết (Có thể sửa)</label>
                             <button onClick={() => copyToClipboard(plotResult)} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 bg-slate-700 px-2 py-1 rounded">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg> Copy
                             </button>
                        </div>
                        <textarea 
                            value={plotResult}
                            onChange={(e) => setPlotResult(e.target.value)}
                            className="w-full bg-slate-900/80 border border-purple-500/30 rounded p-3 text-slate-300 h-96 resize-y focus:ring-1 focus:ring-purple-500 outline-none scrollbar-thin scrollbar-thumb-purple-900"
                            placeholder="Kết quả cốt truyện hiện ở đây..."
                        />
                    </div>
                )}
            </div>

            {/* EXPORT */}
            <div className="mt-8 pt-6 border-t border-slate-700 flex justify-end">
                <Button onClick={handleExport} className="px-8 py-3 text-lg" icon={<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>}>
                    Xuất sang Truyện Mới
                </Button>
            </div>
        </div>
    </div>
  );
};
