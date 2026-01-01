
import React, { useRef, useState } from 'react';
import { Story, POV, StoryType, CreativityLevel, StorySettings } from '../types';
import { Button } from './Button';
import { downloadFile, readFile } from '../utils';
import { Brainstorming } from './Brainstorming';

interface DashboardProps {
  stories: Story[];
  onCreateNew: () => void;
  // New prop to create story with pre-filled data
  onSelectStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  onImportStory: (story: Story) => void;
  // This prop is actually handled by App.tsx, but we can pass a specialized handler
  onCreateFromData?: (data: Partial<StorySettings>) => void; 
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  stories, onCreateNew, onSelectStory, onDeleteStory, onImportStory, onCreateFromData
}) => {
  const [activeTab, setActiveTab] = useState<'stories' | 'brainstorm'>('stories');
  
  // -- Story List Logic --
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleExportTXT = (story: Story) => {
    const s = story.settings;
    const isGame = s.type === StoryType.GAME_FANFICTION;
    const isFanfic = s.type === StoryType.FANFICTION || isGame;
    const line = '--------------------------------------------------\n';
    
    let content = `TIÊU ĐỀ: ${s.title.toUpperCase() || 'KHÔNG TÊN'}\n`;
    content += line;
    content += `THÔNG TIN CHUNG:\n`;
    content += `- Loại: ${s.type}\n`;
    content += `- Thể loại: ${isFanfic ? s.fanficGenre : s.genre}\n`;
    
    content += `\n${line}BỐI CẢNH / THẾ GIỚI:\n${s.worldSetting}\n`;
    content += `\n${line}KỊCH BẢN CHI TIẾT:\n${s.outline}\n`;

    content += `\n${line}NỘI DUNG CHÍNH:\n`;
    story.chapters.forEach(chap => {
        content += `\n\n=== ${chap.title.toUpperCase()} ===\n\n`;
        content += chap.content;
    });

    downloadFile(`${s.title || 'Truyen'}_Full.txt`, content, 'text');
  };

  const handleExportJSON = (story: Story) => {
    const json = JSON.stringify(story, null, 2);
    downloadFile(`${story.settings.title || 'Truyen'}_Backup.json`, json, 'json');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
        const content = await readFile(file);
        try {
            const data = JSON.parse(content);
            if (data.id && data.settings) {
                onImportStory(data as Story);
                if (fileInputRef.current) fileInputRef.current.value = '';
                return;
            }
        } catch (jsonError) {}

        // Fix: Added missing suggestionInstruction property
        const newStory: Story = {
            id: Math.random().toString(36).substr(2, 9),
            lastUpdated: Date.now(),
            settings: {
                title: file.name.replace(/\.txt$/i, '').replace(/_/g, ' '),
                idea: '',
                genre: '',
                detailGenre: '',
                pov: POV.THIRD_OMNISCIENT,
                writingStyle: '',
                worldSetting: '',
                addressing: '',
                outline: '',
                scenarioIdea: '',
                contextIdea: '',
                type: StoryType.ORIGINAL,
                originalWork: '',
                originalAuthor: '',
                referenceLink: '',
                fanficGenre: '',
                creativityLevel: CreativityLevel.BALANCED,
                targetWordCount: 2000,
                authorNote: '',
                isR18: false,
                suggestionInstruction: ''
            },
            chapters: [{
                id: Math.random().toString(36).substr(2, 9),
                index: 0,
                title: 'Nội dung nhập',
                content: content
            }],
            currentChapterIndex: 0
        };
        onImportStory(newStory);
    } catch (err) { alert("Lỗi đọc file."); }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getBadgeStyle = (type: StoryType) => {
    switch (type) {
      case StoryType.GAME_FANFICTION: return 'bg-emerald-900/30 text-emerald-300 border-emerald-500/30';
      case StoryType.FANFICTION: return 'bg-purple-900/30 text-purple-300 border-purple-500/30';
      default: return 'bg-indigo-900/30 text-indigo-300 border-indigo-500/30';
    }
  };

  // --- RENDER ---
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      
      {/* HEADER & TABS */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 border-b border-slate-800 pb-4">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
            Kho Truyện
        </h1>
        
        <div className="flex p-1 bg-slate-900 rounded-lg border border-slate-700">
            <button 
                onClick={() => setActiveTab('stories')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'stories' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
                Tác phẩm của tôi
            </button>
            <button 
                onClick={() => setActiveTab('brainstorm')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'brainstorm' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
                Ý tưởng chi tiết
            </button>
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className="min-h-[60vh]">
        {/* TAB 1: STORY LIST */}
        {activeTab === 'stories' && (
            <div className="space-y-6 animate-fade-in">
                <div className="flex justify-end gap-3">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium flex items-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        Nhập File
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json,.txt" className="hidden" />
                    
                    <Button onClick={onCreateNew} icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>}>
                        Sáng tác mới
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {stories.length === 0 ? (
                        <div className="col-span-full py-20 text-center text-slate-500 bg-slate-900/50 rounded-xl border border-dashed border-slate-800">
                            Chưa có tác phẩm nào.
                        </div>
                    ) : (
                        stories.map(story => (
                            <div key={story.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-indigo-500/50 transition-all shadow-lg group relative flex flex-col h-full">
                                {deleteConfirmId === story.id && (
                                    <div className="absolute inset-0 bg-slate-900/95 z-20 rounded-xl flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                                        <p className="text-white mb-4 font-medium">Xóa tác phẩm này?</p>
                                        <div className="flex gap-3">
                                            <Button variant="danger" onClick={() => onDeleteStory(story.id)} className="!py-1 !text-xs">Xóa</Button>
                                            <Button variant="secondary" onClick={() => setDeleteConfirmId(null)} className="!py-1 !text-xs">Hủy</Button>
                                        </div>
                                    </div>
                                )}
                                <div className="flex justify-between items-start mb-3">
                                    <div className={`text-xs px-2 py-1 rounded border ${getBadgeStyle(story.settings.type)}`}>
                                        {story.settings.type === StoryType.GAME_FANFICTION ? 'ĐN Game' : (story.settings.type === StoryType.FANFICTION ? 'Đồng Nhân' : 'Sáng Tác')}
                                    </div>
                                    <span className="text-xs text-slate-500">{new Date(story.lastUpdated).toLocaleDateString('vi-VN')}</span>
                                </div>
                                <h3 className="text-xl font-bold text-slate-100 mb-2 truncate" title={story.settings.title}>{story.settings.title || "Chưa đặt tên"}</h3>
                                <p className="text-slate-400 text-sm line-clamp-2 mb-4 h-10">{story.settings.idea || "Chưa có ý tưởng..."}</p>
                                <div className="mt-auto space-y-3">
                                    <button onClick={() => onSelectStory(story)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded text-sm font-medium transition-colors">Vào viết truyện</button>
                                    <div className="flex items-center justify-between border-t border-slate-700/50 pt-2">
                                        <div className="flex gap-1">
                                            <button onClick={() => handleExportTXT(story)} className="px-2 py-1 text-xs text-slate-400 hover:text-white bg-slate-900 rounded">TXT</button>
                                            <button onClick={() => handleExportJSON(story)} className="px-2 py-1 text-xs text-slate-400 hover:text-white bg-slate-900 rounded">JSON</button>
                                        </div>
                                        <button onClick={() => setDeleteConfirmId(story.id)} className="px-2 py-1 text-xs text-red-500 hover:bg-red-900/20 rounded">Xóa</button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        )}

        {/* TAB 2: BRAINSTORMING */}
        {activeTab === 'brainstorm' && (
            <Brainstorming 
                onCreateFromData={(data) => onCreateFromData && onCreateFromData(data)} 
            />
        )}
      </div>
    </div>
  );
};
