
import React, { useState, useEffect, useMemo } from 'react';
import { Dashboard } from './components/Dashboard';
import { StoryForm } from './components/StoryForm';
import { WritingView } from './components/WritingView';
import { Story, StorySettings, POV, StoryType, CreativityLevel } from './types';

const generateId = () => Math.random().toString(36).substr(2, 9);

const DEFAULT_SETTINGS: StorySettings = {
  title: '',
  idea: '',
  genre: '',
  pov: POV.THIRD_OMNISCIENT,
  writingStyle: 'Hấp dẫn, giàu cảm xúc',
  detailGenre: '',
  worldSetting: '',
  contextIdea: '', 
  addressing: 'Ta - Ngươi',
  outline: '',
  scenarioIdea: '',
  targetWordCount: 1500, 
  authorNote: '', 
  isR18: false,
  type: StoryType.ORIGINAL,
  originalWork: '',
  originalAuthor: '',
  referenceLink: '',
  fanficGenre: '',
  creativityLevel: CreativityLevel.BALANCED,
  suggestionInstruction: ''
};

function App() {
  const [stories, setStories] = useState<Story[]>(() => {
    try {
      const saved = localStorage.getItem('ai_stories_data_v2');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [view, setView] = useState<'dashboard' | 'setup' | 'writing'>(() => {
    return (localStorage.getItem('ai_app_view') as any) || 'dashboard';
  });
  
  const [currentStoryId, setCurrentStoryId] = useState<string | null>(() => {
    return localStorage.getItem('ai_current_story_id');
  });

  const currentStory = useMemo(() => 
    stories.find(s => s.id === currentStoryId) || null
  , [stories, currentStoryId]);

  useEffect(() => {
    localStorage.setItem('ai_stories_data_v2', JSON.stringify(stories));
  }, [stories]);

  useEffect(() => {
    localStorage.setItem('ai_app_view', view);
  }, [view]);

  useEffect(() => {
    if (currentStoryId) {
      localStorage.setItem('ai_current_story_id', currentStoryId);
    } else {
      localStorage.removeItem('ai_current_story_id');
    }
  }, [currentStoryId]);

  const handleCreateNew = () => {
    const newStory: Story = {
      id: generateId(),
      lastUpdated: Date.now(),
      settings: { ...DEFAULT_SETTINGS },
      chapters: [{
        id: generateId(),
        index: 0,
        title: 'Chương 1',
        content: ''
      }],
      currentChapterIndex: 0
    };
    setStories(prev => [newStory, ...prev]);
    setCurrentStoryId(newStory.id);
    setView('setup');
  };

  const handleCreateFromData = (data: Partial<StorySettings>) => {
    const newStory: Story = {
      id: generateId(),
      lastUpdated: Date.now(),
      settings: { ...DEFAULT_SETTINGS, ...data },
      chapters: [{
        id: generateId(),
        index: 0,
        title: 'Chương 1',
        content: ''
      }],
      currentChapterIndex: 0
    };
    setStories(prev => [newStory, ...prev]);
    setCurrentStoryId(newStory.id);
    setView('setup');
  };

  const handleSelectStory = (story: Story) => {
    setCurrentStoryId(story.id);
    if (story.settings.outline) {
        setView('writing');
    } else {
        setView('setup');
    }
  };

  const handleDeleteStory = (id: string) => {
    if (confirm("Xóa vĩnh viễn truyện này?")) {
      setStories(prev => prev.filter(s => s.id !== id));
      if (currentStoryId === id) {
          setCurrentStoryId(null);
          setView('dashboard');
      }
    }
  };

  const handleImportStory = (story: Story) => {
    setStories(prev => [story, ...prev.filter(s => s.id !== story.id)]);
  };

  const updateCurrentStory = (updatedStory: Story) => {
    setStories(prev => prev.map(s => s.id === updatedStory.id ? updatedStory : s));
  };

  const handleSettingsChange = (newSettings: StorySettings) => {
    if (currentStory) {
        updateCurrentStory({ ...currentStory, settings: newSettings, lastUpdated: Date.now() });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-sans selection:bg-indigo-500/30">
        {view === 'dashboard' && (
            <Dashboard 
                stories={stories} 
                onCreateNew={handleCreateNew}
                onCreateFromData={handleCreateFromData}
                onSelectStory={handleSelectStory}
                onDeleteStory={handleDeleteStory}
                onImportStory={handleImportStory}
            />
        )}
        {view === 'setup' && currentStory && (
            <div className="max-w-4xl mx-auto p-4 lg:p-8 animate-fade-in">
                 <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => setView('dashboard')} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <h2 className="text-2xl font-bold">Thiết lập truyện</h2>
                 </div>
                 <StoryForm 
                    settings={currentStory.settings} 
                    onChange={handleSettingsChange}
                    onStartWriting={() => setView('writing')}
                 />
            </div>
        )}
        {view === 'writing' && currentStory && (
            <WritingView 
                story={currentStory} 
                onUpdateStory={updateCurrentStory} 
                onBackToSetup={() => setView('setup')}
            />
        )}
    </div>
  );
}

export default App;
