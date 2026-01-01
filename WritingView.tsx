import React, { useState, useRef, useEffect } from 'react';
import { Story, Chapter, StorySettings } from '../types';
import { Button } from './Button';
import { writeChapterStream, generateNextChapterSuggestions } from '../services/geminiService';

interface WritingViewProps {
  story: Story;
  onUpdateStory: (story: Story) => void;
  onBackToSetup: () => void;
}

export const WritingView: React.FC<WritingViewProps> = ({ story, onUpdateStory, onBackToSetup }) => {
  const [isWriting, setIsWriting] = useState(false);
  const [isManualEditing, setIsManualEditing] = useState(false);
  const [nextChapterIdea, setNextChapterIdea] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'CHAPTERS' | 'IDEAS' | 'SUGGEST'>('CHAPTERS');
  const [isReadMode, setIsReadMode] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const contentEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentChapter = story.chapters[story.currentChapterIndex];

  useEffect(() => {
    if (isWriting && contentEndRef.current && !isManualEditing) {
        contentEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentChapter?.content, isWriting, isManualEditing]);

  const handleManualContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    const updatedChapters = [...story.chapters];
    updatedChapters[story.currentChapterIndex] = {
        ...updatedChapters[story.currentChapterIndex],
        content: newContent
    };
    onUpdateStory({ ...story, chapters: updatedChapters, lastUpdated: Date.now() });
  };

  const handleSettingChange = (key: keyof StorySettings, value: string) => {
      onUpdateStory({
          ...story,
          settings: { ...story.settings, [key]: value },
          lastUpdated: Date.now()
      });
  };

  const handleWrite = async () => {
    if (isManualEditing) setIsManualEditing(false);
    setIsWriting(true);
    abortControllerRef.current = new AbortController();

    const prevContent = story.currentChapterIndex > 0 ? story.chapters[story.currentChapterIndex - 1].content : null;
    let currentContent = currentChapter.content || "";

    try {
      const stream = writeChapterStream(
          story.settings, 
          story.currentChapterIndex, 
          prevContent, 
          nextChapterIdea,
          abortControllerRef.current.signal
      );
      
      for await (const chunk of stream) {
        currentContent += chunk;
        const updatedChapters = [...story.chapters];
        updatedChapters[story.currentChapterIndex] = { ...updatedChapters[story.currentChapterIndex], content: currentContent };
        onUpdateStory({ ...story, chapters: updatedChapters, lastUpdated: Date.now() });
      }
      setNextChapterIdea(""); 
    } catch (e) { console.error(e); } 
    finally { setIsWriting(false); }
  };

  const handleGetSuggestions = async () => {
      setIsSuggesting(true);
      setSuggestions([]);
      const currentContent = currentChapter.content || "";
      const ideas = await generateNextChapterSuggestions(story.settings, story.currentChapterIndex, currentContent);
      setSuggestions(ideas);
      setIsSuggesting(false);
  };

  if (!currentChapter) return null;

  return (
    <div className="flex h-screen bg-[#020617] text-slate-200 overflow-hidden relative">
      
      {/* SIDEBAR */}
      {isSidebarOpen && <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />}
      
      <div className={`fixed inset-y-0 left-0 w-80 md:w-96 bg-[#0f172a] border-r border-slate-800 z-50 transform transition-transform duration-300 ease-in-out flex flex-col shadow-2xl ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="truncate">
                  <h1 className="text-lg font-bold text-indigo-400 truncate">{story.settings.title || "Truyện Mới"}</h1>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Workspace</span>
              </div>
              <div className="flex gap-2">
                  <button onClick={onBackToSetup} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors" title="Cài đặt">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                  <button onClick={() => setIsSidebarOpen(false)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
              </div>
          </div>

          <div className="flex border-b border-slate-800 text-[10px] font-bold text-slate-500">
              {['CHAPTERS', 'IDEAS', 'SUGGEST'].map(tab => (
                  <button 
                    key={tab}
                    onClick={() => setSidebarTab(tab as any)}
                    className={`flex-1 py-3 text-center transition-all ${sidebarTab === tab ? 'text-indigo-400 border-b-2 border-indigo-400 bg-indigo-500/5' : 'hover:text-slate-300'}`}
                  >
                      {tab === 'CHAPTERS' ? 'CHƯƠNG' : tab === 'IDEAS' ? 'Ý TƯỞNG' : 'GỢI Ý'}
                  </button>
              ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {sidebarTab === 'CHAPTERS' && (
                  <div className="space-y-2">
                    {story.chapters.map((chap, idx) => (
                        <div 
                            key={chap.id}
                            onClick={() => { onUpdateStory({...story, currentChapterIndex: idx}); setIsSidebarOpen(false); }}
                            className={`p-3 rounded-xl cursor-pointer border transition-all ${idx === story.currentChapterIndex ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-100 shadow-lg' : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                        >
                            <div className="text-sm font-bold truncate">Chương {idx + 1}: {chap.title}</div>
                            <div className="text-[10px] opacity-60 truncate mt-1">{chap.content || "Đang chờ chấp bút..."}</div>
                        </div>
                    ))}
                    <button 
                        onClick={() => {
                            const newIdx = story.chapters.length;
                            const newChap = { id: Math.random().toString(), index: newIdx, title: `Chương ${newIdx+1}`, content: "" };
                            onUpdateStory({...story, chapters: [...story.chapters, newChap], currentChapterIndex: newIdx});
                        }}
                        className="w-full py-3 rounded-xl border border-dashed border-slate-700 text-slate-500 text-xs font-bold hover:border-indigo-500 hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
                    >
                        + Thêm chương mới
                    </button>
                  </div>
              )}
              
              {sidebarTab === 'IDEAS' && (
                  <div className="space-y-4 animate-fade-in">
                      <div className="space-y-2">
                          <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Kịch bản (Outline)</label>
                          <textarea 
                              value={story.settings.outline || ""}
                              onChange={(e) => handleSettingChange('outline', e.target.value)}
                              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-xs text-slate-300 focus:ring-1 focus:ring-indigo-500 outline-none min-h-[250px] resize-none"
                              placeholder="Kịch bản chi tiết của bộ truyện..."
                          />
                      </div>
                      <div className="space-y-2">
                          <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Lưu ý tác giả</label>
                          <textarea 
                              value={story.settings.authorNote || ""}
                              onChange={(e) => handleSettingChange('authorNote', e.target.value)}
                              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-xs text-slate-300 focus:ring-1 focus:ring-emerald-500 outline-none min-h-[100px] resize-none"
                              placeholder="Lưu ý đặc biệt cho AI..."
                          />
                      </div>
                  </div>
              )}

              {sidebarTab === 'SUGGEST' && (
                  <div className="space-y-4 animate-fade-in">
                      <div className="bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30 space-y-3">
                          <p className="text-[10px] text-indigo-300 italic text-center leading-relaxed">AI sẽ dựa trên nội dung hiện tại và chỉ đạo của bạn để đề xuất kịch bản.</p>
                          <textarea 
                              value={story.settings.suggestionInstruction || ""}
                              onChange={(e) => handleSettingChange('suggestionInstruction', e.target.value)}
                              placeholder="VD: Hãy đề xuất cảnh chiến đấu hoặc một bí mật bị tiết lộ..."
                              className="w-full bg-[#020617] border border-slate-700 rounded-lg p-2 text-[11px] text-slate-300 focus:ring-1 focus:ring-indigo-500 outline-none h-20 resize-none"
                          />
                          <Button onClick={handleGetSuggestions} isLoading={isSuggesting} className="w-full !py-2 text-xs">
                              {isSuggesting ? "Đang suy luận..." : "Brainstorm Ngay"}
                          </Button>
                      </div>

                      <div className="space-y-3">
                          {suggestions.map((idea, idx) => (
                              <div key={idx} className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl hover:border-indigo-500/40 transition-all group">
                                  <div className="flex justify-between items-center mb-2">
                                      <span className="text-[10px] font-bold text-indigo-400">GỢI Ý {idx + 1}</span>
                                      <button 
                                          onClick={() => { setNextChapterIdea(idea); setIsSidebarOpen(false); }}
                                          className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-md transition-colors font-bold"
                                      >Dùng</button>
                                  </div>
                                  <p className="text-xs text-slate-400 leading-relaxed group-hover:text-slate-200 transition-colors">{idea}</p>
                              </div>
                          ))}
                      </div>
                  </div>
              )}
          </div>
      </div>

      {/* MAIN WRITER */}
      <div className="flex-1 flex flex-col relative">
        <header className={`flex justify-between items-center p-4 transition-opacity duration-500 ${isReadMode ? 'opacity-0' : 'opacity-100'}`}>
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-500 tracking-[0.2em] uppercase">Draft Mode</span>
                <button onClick={() => setIsReadMode(!isReadMode)} className="p-2 text-slate-500 hover:text-indigo-400 transition-colors">
                    {isReadMode ? <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg> : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>}
                </button>
            </div>
        </header>

        <main className={`flex-1 overflow-y-auto px-6 py-10 md:py-20 transition-all duration-700 ${isReadMode ? 'max-w-2xl' : 'max-w-3xl'} mx-auto w-full`}>
            <input 
                value={currentChapter.title}
                onChange={(e) => {
                    const updated = [...story.chapters];
                    updated[story.currentChapterIndex] = { ...currentChapter, title: e.target.value };
                    onUpdateStory({...story, chapters: updated});
                }}
                className="w-full bg-transparent border-none text-3xl md:text-5xl font-serif font-bold text-white mb-10 outline-none placeholder:text-slate-800"
                placeholder="Tiêu đề chương..."
            />

            <textarea
                ref={textareaRef}
                value={currentChapter.content}
                onChange={handleManualContentChange}
                readOnly={isWriting}
                className={`w-full min-h-[60vh] bg-transparent border-none text-lg md:text-xl font-serif text-slate-300 leading-relaxed outline-none resize-none placeholder:text-slate-800 transition-opacity ${isWriting ? 'opacity-80' : 'opacity-100'}`}
                placeholder="Nội dung chương truyện sẽ hiện ra ở đây..."
            />
            
            {isWriting && (
                <div className="flex items-center gap-3 text-indigo-400 font-serif italic mt-6 animate-pulse">
                    <div className="flex gap-1"><span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span><span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span><span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span></div>
                    <span>AI đang nặn từng chữ...</span>
                </div>
            )}
            <div ref={contentEndRef} className="h-40" />
        </main>

        <div className={`absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#020617] via-[#020617] to-transparent transition-transform duration-500 ${isReadMode ? 'translate-y-full' : 'translate-y-0'}`}>
            <div className="max-w-3xl mx-auto bg-[#0f172a] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden group focus-within:border-indigo-500/50 transition-all">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-900/50 border-b border-slate-800">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Chỉ đạo chương tiếp theo</span>
                    <span className="text-[9px] text-slate-600 font-mono">Len: {currentChapter.content.length}</span>
                </div>
                <div className="flex items-end p-2 gap-2">
                    <textarea
                        value={nextChapterIdea}
                        onChange={(e) => setNextChapterIdea(e.target.value)}
                        placeholder="VD: Viết về một kẻ thù bí ẩn..."
                        rows={1}
                        disabled={isWriting}
                        className="flex-1 bg-transparent border-none outline-none text-sm p-2 text-slate-200 resize-none max-h-32 scrollbar-none"
                    />
                    <div className="flex gap-2">
                         {isWriting ? (
                            <button onClick={() => abortControllerRef.current?.abort()} className="bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white p-2 rounded-xl transition-all">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="6" width="12" height="12"></rect></svg>
                            </button>
                         ) : (
                            <button onClick={handleWrite} className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl shadow-lg shadow-indigo-600/20 transition-all transform hover:scale-105">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
                            </button>
                         )}
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};