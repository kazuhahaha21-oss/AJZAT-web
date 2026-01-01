import React, { useState, useRef } from 'react';
import { StorySettings, POV, StoryType, CreativityLevel } from '../types';
import { Button } from './Button';
import { FileTextarea } from './FileTextarea';
import { FileInput } from './FileInput';
import { generateOutlineStream, refineOutlineStream, generateFanficWorldStream, generateOriginalWorldStream, updateOutlineStream } from '../services/geminiService';

interface StoryFormProps {
  settings: StorySettings;
  onChange: (newSettings: StorySettings) => void;
  onStartWriting: () => void;
}

export const StoryForm: React.FC<StoryFormProps> = ({ settings, onChange, onStartWriting }) => {
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [isRefiningOutline, setIsRefiningOutline] = useState(false);
  const [isUpdatingOutline, setIsUpdatingOutline] = useState(false);
  const [isGeneratingWorld, setIsGeneratingWorld] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState("");
  const [updateOutlineContent, setUpdateOutlineContent] = useState(""); 
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleChange = (key: keyof StorySettings, value: any) => {
    onChange({ ...settings, [key]: value });
  };

  // --- Handlers ---
  const handleGenerateFanficWorld = async () => {
    if (!settings.originalWork) return alert("Vui lòng nhập tên tác phẩm/game gốc.");
    if (!settings.idea.trim()) return alert("Vui lòng nhập ý tưởng đồng nhân trước để AI phân tích.");
    
    setIsGeneratingWorld(true);
    abortControllerRef.current = new AbortController();
    let currentText = "";

    try {
      const stream = generateFanficWorldStream(settings, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        currentText += chunk;
        handleChange('worldSetting', currentText);
      }
    } catch (e) { console.log(e); }
    finally { setIsGeneratingWorld(false); }
  };

  const handleGenerateOriginalWorld = async () => {
    if (!settings.contextIdea?.trim()) return alert("Vui lòng nhập ý tưởng bối cảnh trước.");
    
    setIsGeneratingWorld(true);
    abortControllerRef.current = new AbortController();
    let currentText = "";

    try {
      const stream = generateOriginalWorldStream(settings, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        currentText += chunk;
        handleChange('worldSetting', currentText);
      }
    } catch (e) { console.log(e); }
    finally { setIsGeneratingWorld(false); }
  };

  const handleGenerateOutline = async () => {
    // Với Đồng nhân, kiểm tra scenarioIdea, với truyện thường kiểm tra idea
    const hasIdea = settings.type === StoryType.ORIGINAL ? settings.idea.trim() : settings.scenarioIdea.trim();
    if (!hasIdea && settings.type !== StoryType.ORIGINAL) return alert("Vui lòng nhập ý tưởng kịch bản / diễn biến chính.");
    if (!settings.idea.trim() && settings.type === StoryType.ORIGINAL) return alert("Vui lòng nhập ý tưởng cốt truyện.");
    
    setIsGeneratingOutline(true);
    abortControllerRef.current = new AbortController();
    let currentText = "";
    
    try {
      const stream = generateOutlineStream(settings, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        currentText += chunk;
        handleChange('outline', currentText);
      }
    } catch (e) { console.log(e); } 
    finally { setIsGeneratingOutline(false); }
  };

  const handleUpdateOutline = async () => {
      if (!settings.outline.trim()) return alert("Chưa có kịch bản gốc để cập nhật.");
      if (!updateOutlineContent.trim()) return alert("Vui lòng nhập nội dung cần viết tiếp hoặc cập nhật.");

      setIsUpdatingOutline(true);
      abortControllerRef.current = new AbortController();
      let currentText = ""; 

      try {
          const stream = updateOutlineStream(
              settings, 
              settings.outline, 
              updateOutlineContent, 
              abortControllerRef.current.signal
          );

          for await (const chunk of stream) {
              currentText += chunk;
              handleChange('outline', currentText);
          }
          setUpdateOutlineContent(""); 
      } catch (e) {
          console.log(e);
      } finally {
          setIsUpdatingOutline(false);
      }
  };

  const handleRefineOutline = async () => {
    if (!settings.outline.trim() || !refineInstruction.trim()) return;
    setIsRefiningOutline(true);
    abortControllerRef.current = new AbortController();
    let currentText = "Đang chỉnh sửa kịch bản...\n\n";
    
    try {
      const stream = refineOutlineStream(settings.outline, refineInstruction, abortControllerRef.current.signal);
      for await (const chunk of stream) {
        currentText += chunk;
        handleChange('outline', currentText);
      }
      setRefineInstruction("");
    } catch (e) { console.log(e); }
    finally { setIsRefiningOutline(false); }
  };

  const stopAI = () => {
    abortControllerRef.current?.abort();
    setIsGeneratingOutline(false);
    setIsRefiningOutline(false);
    setIsGeneratingWorld(false);
    setIsUpdatingOutline(false);
  };

  const isFanfic = settings.type === StoryType.FANFICTION;
  const isGameFanfic = settings.type === StoryType.GAME_FANFICTION;
  const isAnyFanfic = isFanfic || isGameFanfic;

  // Labels logic
  const workLabel = isGameFanfic ? "Tựa Game muốn viết truyện" : "Tên truyện gốc (Original Work)";
  const authorLabel = isGameFanfic ? "Nhà phát hành / Studio" : "Tác giả gốc";
  const refLinkLabel = isGameFanfic ? "Link tham khảo cốt truyện/Wiki phiên bản đó" : "Link tham khảo (Wiki/Fandom)";

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-xl space-y-8 animate-fade-in">
      
      {/* 0. Type Selection & 18+ Toggle */}
      <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 flex flex-col sm:flex-row bg-slate-900 p-1 rounded-lg border border-slate-700 gap-1">
            <button
              onClick={() => handleChange('type', StoryType.ORIGINAL)}
              className={`flex-1 py-2 px-2 rounded-md text-sm font-bold transition-all ${settings.type === StoryType.ORIGINAL ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Truyện Sáng Tác
            </button>
            <button
              onClick={() => handleChange('type', StoryType.FANFICTION)}
              className={`flex-1 py-2 px-2 rounded-md text-sm font-bold transition-all ${settings.type === StoryType.FANFICTION ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Truyện Đồng Nhân
            </button>
            <button
              onClick={() => handleChange('type', StoryType.GAME_FANFICTION)}
              className={`flex-1 py-2 px-2 rounded-md text-sm font-bold transition-all ${settings.type === StoryType.GAME_FANFICTION ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Đồng Nhân Game
            </button>
          </div>

          <label className={`flex items-center gap-3 cursor-pointer border px-4 py-2 rounded-lg transition-all ${settings.isR18 ? 'bg-red-900/30 border-red-500/50 hover:bg-red-900/50' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
              <div className="relative">
                  <input
                      type="checkbox"
                      checked={settings.isR18}
                      onChange={(e) => handleChange('isR18', e.target.checked)}
                      className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-red-600"></div>
              </div>
              <div className="flex flex-col">
                  <span className={`font-bold text-sm ${settings.isR18 ? 'text-red-400' : 'text-slate-400'}`}>Chế độ 18+</span>
                  <span className="text-[10px] text-slate-500">{settings.isR18 ? 'Chuyên gia truyện người lớn' : 'Viết truyện bình thường'}</span>
              </div>
          </label>
      </div>

      {/* 1. Basic Info */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-indigo-400 border-b border-slate-700 pb-2">
            1. Thông tin chung
        </h3>
        <FileInput 
            label="Tên bộ truyện (Của bạn)" 
            value={settings.title} 
            onChange={(val) => handleChange('title', val)} 
            placeholder="Nhập tên tác phẩm..."
        />
        
        {/* Fanfic Inputs (Both Normal and Game) */}
        {isAnyFanfic && (
            <div className="p-4 bg-slate-900/50 rounded-lg border border-indigo-500/30 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FileInput 
                        label={workLabel} 
                        value={settings.originalWork} 
                        onChange={(val) => handleChange('originalWork', val)}
                        placeholder={isGameFanfic ? "VD: Elden Ring, Genshin Impact..." : "VD: Harry Potter, Naruto..."}
                    />
                    <FileInput 
                        label={authorLabel} 
                        value={settings.originalAuthor} 
                        onChange={(val) => handleChange('originalAuthor', val)}
                        placeholder={isGameFanfic ? "VD: FromSoftware, HoYoverse..." : "Tác giả của truyện gốc"}
                    />
                </div>
                <FileInput 
                    label={refLinkLabel} 
                    value={settings.referenceLink} 
                    onChange={(val) => handleChange('referenceLink', val)}
                    placeholder="https://..."
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">Thể loại Đồng nhân</label>
                        <input
                            type="text"
                            value={settings.fanficGenre}
                            onChange={(e) => handleChange('fanficGenre', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200"
                            placeholder="VD: Xuyên không, Hệ thống, Biến thân..."
                        />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">Mức độ sáng tạo</label>
                        <select
                            value={settings.creativityLevel}
                            onChange={(e) => handleChange('creativityLevel', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200"
                        >
                            {Object.values(CreativityLevel).map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                     </div>
                </div>
            </div>
        )}

        {/* Common Inputs */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!isAnyFanfic && (
                 <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Thể loại</label>
                    <input
                        type="text"
                        value={settings.genre}
                        onChange={(e) => handleChange('genre', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200"
                        placeholder="VD: Tiên hiệp, Đô thị..."
                    />
                </div>
            )}
            <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Ngôi kể chính</label>
                <select
                    value={settings.pov}
                    onChange={(e) => handleChange('pov', e.target.value as POV)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200"
                >
                    {Object.values(POV).map(p => <option key={p} value={p}>{p}</option>)}
                </select>
            </div>
        </div>
      </section>

      {/* 2. World Setting */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-indigo-400 border-b border-slate-700 pb-2">
            2. {isAnyFanfic ? "Phát triển Thế giới Đồng nhân" : "Bối cảnh Thế giới"}
        </h3>
        
        {/* A. Đồng Nhân Logic */}
        {isAnyFanfic && (
            <div className="space-y-4">
                 <div className="bg-indigo-900/20 p-4 rounded-lg border border-indigo-500/20">
                     <p className="text-sm text-slate-300 mb-2">
                         <b>Bước 1:</b> Nhập tiền đề/ý tưởng đồng nhân (Ví dụ: Nhân vật xuyên không, thời điểm bắt đầu...).
                     </p>
                     <FileTextarea
                        label="Tiền đề Thế giới / Ý tưởng thay đổi"
                        value={settings.idea}
                        onChange={(val) => handleChange('idea', val)}
                        placeholder="VD: Main xuyên vào trước sự kiện chính 500 năm, trở thành trùm ẩn cư..."
                        rows={3}
                    />
                </div>

                <div className="bg-indigo-900/20 p-4 rounded-lg border border-indigo-500/20">
                    <p className="text-sm text-slate-300 mb-3">
                        <b>Bước 2:</b> AI phân tích để tái tạo thế giới mới.
                    </p>
                    <div className="flex gap-2">
                         <Button 
                            onClick={handleGenerateFanficWorld} 
                            disabled={isGeneratingWorld}
                            isLoading={isGeneratingWorld}
                            className="w-full"
                            variant="secondary"
                            icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1 4-10z"/></svg>}
                        >
                            Phân tích & Tạo Thế Giới Đồng Nhân
                        </Button>
                         {isGeneratingWorld && <Button variant="danger" onClick={stopAI}>Dừng</Button>}
                    </div>
                </div>
            </div>
        )}

        {/* B. Sáng Tác Logic */}
        {!isAnyFanfic && (
            <div className="space-y-4">
                 <div className="bg-indigo-900/20 p-4 rounded-lg border border-indigo-500/20">
                     <p className="text-sm text-slate-300 mb-2">
                         <b>Bước 1:</b> Nhập các ý tưởng rời rạc về thế giới bạn muốn tạo (Địa lý, hệ thống sức mạnh, các phe phái...).
                     </p>
                     <FileTextarea
                        label="Ý tưởng Bối cảnh (Input)"
                        value={settings.contextIdea || ''}
                        onChange={(val) => handleChange('contextIdea', val)}
                        placeholder="VD: Một thế giới đảo bay trên trời, người dân dùng cánh cơ khí. Có 3 đế quốc đang tranh giành nguồn năng lượng..."
                        rows={3}
                    />
                     <div className="mt-3">
                         <Button 
                            onClick={handleGenerateOriginalWorld} 
                            disabled={isGeneratingWorld}
                            isLoading={isGeneratingWorld}
                            className="w-full"
                            variant="secondary"
                            icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/><line x1="17" y1="4.5" x2="17" y2="2"/></svg>}
                        >
                            Tạo Bối Cảnh Truyện
                        </Button>
                         {isGeneratingWorld && <Button variant="danger" onClick={stopAI} className="mt-2 w-full">Dừng</Button>}
                     </div>
                </div>
            </div>
        )}

        <FileTextarea 
            label={isAnyFanfic ? "Kết quả Thế giới Đồng nhân (Sau phân tích)" : "Bối cảnh Truyện (Kết quả)"}
            value={settings.worldSetting} 
            onChange={(val) => handleChange('worldSetting', val)}
            placeholder={isAnyFanfic ? "Kết quả phân tích thế giới kết hợp với ý tưởng sẽ hiện ở đây..." : "Mô tả thế giới chi tiết sẽ hiện ở đây sau khi AI tạo..."}
            rows={6}
        />
      </section>

      {/* 3. Outline */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-indigo-400 border-b border-slate-700 pb-2">
            3. Kịch bản chi tiết & Cấu hình viết
        </h3>

        {/* Writing Config (Style, Addressing, Word Count) */}
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-600 space-y-4 mb-4">
            <h4 className="font-bold text-slate-300">Cấu hình viết (Dùng cho Kịch bản & Chương truyện)</h4>
            
            <FileTextarea 
                label="Thể loại chi tiết (Chi tiết hóa các tag, dòng truyện...)" 
                value={settings.detailGenre} 
                onChange={(val) => handleChange('detailGenre', val)}
                rows={2}
                placeholder="VD: Dark Fantasy, Harem, Hệ thống, Kịch tính cao, Không não tàn..."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <FileTextarea 
                    label="Văn phong / Giọng văn" 
                    value={settings.writingStyle} 
                    onChange={(val) => handleChange('writingStyle', val)}
                    rows={2}
                    placeholder="VD: Hài hước, đen tối, hoa mỹ..."
                />
                 <FileTextarea 
                    label="Kiểu xưng hô" 
                    value={settings.addressing} 
                    onChange={(val) => handleChange('addressing', val)}
                    rows={2}
                    placeholder="VD: Ta/Ngươi, Tôi/Cậu..."
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Số chữ mục tiêu mỗi chương (AI sẽ cố gắng tuân thủ)</label>
                <input
                    type="number"
                    value={settings.targetWordCount || 2000}
                    onChange={(e) => handleChange('targetWordCount', parseInt(e.target.value) || 2000)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    placeholder="2000"
                    min="500"
                    max="10000"
                />
            </div>
        </div>
        
        {/* Scenario Idea Input */}
        {isAnyFanfic ? (
            <div className="bg-emerald-900/10 p-4 rounded-lg border border-emerald-500/30">
                <p className="text-sm text-slate-300 mb-2">
                    <b>Bước 3:</b> Nhập ý tưởng cốt truyện, các sự kiện chính bạn muốn xảy ra trong thế giới đã tạo ở trên.
                </p>
                <FileTextarea
                    label="Ý tưởng Kịch bản / Diễn biến chính"
                    value={settings.scenarioIdea || ''}
                    onChange={(val) => handleChange('scenarioIdea', val)}
                    placeholder="VD: Main đi tìm cổ vật A, gặp Boss B, thu nhận đệ tử C. Kết thúc arc 1 là đánh bại trùm khu vực..."
                    rows={4}
                />
            </div>
        ) : (
            <div className="bg-emerald-900/10 p-4 rounded-lg border border-emerald-500/30">
                 <p className="text-sm text-slate-300 mb-2">
                    <b>Bước 2 (Tiếp theo):</b> Nhập ý tưởng cốt truyện chính (Diễn biến câu chuyện, không phải bối cảnh).
                </p>
                <FileTextarea
                    label="Ý tưởng cốt truyện"
                    value={settings.idea}
                    onChange={(val) => handleChange('idea', val)}
                    placeholder="Nhập ý tưởng cốt lõi của câu chuyện..."
                    rows={3}
                />
            </div>
        )}

        <div className="flex gap-2 pt-2">
            <Button 
                onClick={handleGenerateOutline} 
                disabled={isGeneratingOutline || isRefiningOutline || isUpdatingOutline}
                isLoading={isGeneratingOutline}
                className="flex-1"
                icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>}
            >
                {isAnyFanfic ? "Tổng hợp & Viết Kịch Bản Chi Tiết" : "Tạo Kịch Bản Chi Tiết"}
            </Button>
             {isGeneratingOutline && <Button variant="danger" onClick={stopAI}>Dừng</Button>}
        </div>

        <FileTextarea 
            label="Nội dung Kịch bản"
            value={settings.outline}
            onChange={(val) => handleChange('outline', val)}
            rows={10}
            placeholder="Kịch bản chi tiết sẽ xuất hiện ở đây..."
        />

        {/* Feature: Update/Continue Outline */}
        <div className="bg-slate-900/80 p-4 rounded-xl border border-indigo-500/30 shadow-inner space-y-3">
             <div className="flex items-center gap-2 mb-1">
                 <div className="bg-indigo-500/20 p-1.5 rounded-full text-indigo-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                 </div>
                 <h4 className="text-base font-bold text-indigo-300">Cập nhật / Viết tiếp Kịch bản</h4>
             </div>
             
             <p className="text-xs text-slate-400">
                Nhập nội dung diễn biến tiếp theo hoặc tải file .txt chứa ý tưởng mới. AI sẽ tích hợp vào kịch bản hiện tại.
             </p>
             
             <FileTextarea 
                label=""
                value={updateOutlineContent}
                onChange={setUpdateOutlineContent}
                placeholder="VD: Nhân vật A phát hiện bí mật động trời, dẫn đến cuộc chiến ở phần tiếp theo..."
                rows={4}
             />
             
             <div className="flex gap-2">
                 <Button 
                    onClick={handleUpdateOutline}
                    disabled={isUpdatingOutline || isGeneratingOutline || isRefiningOutline}
                    isLoading={isUpdatingOutline}
                    className="w-full"
                    variant="primary"
                    icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/></svg>}
                 >
                    Cập nhật Kịch bản ngay
                 </Button>
                 {isUpdatingOutline && <Button variant="danger" onClick={stopAI}>Dừng</Button>}
             </div>
        </div>

        {/* Simple Refine */}
        <div className="bg-slate-900 p-3 rounded-lg border border-slate-700 space-y-2 opacity-80 hover:opacity-100 transition-opacity">
            <label className="text-sm font-medium text-slate-400">Chỉnh sửa nhanh (Văn phong, lỗi logic...)</label>
            <div className="flex gap-2">
                <input 
                    type="text" 
                    value={refineInstruction}
                    onChange={(e) => setRefineInstruction(e.target.value)}
                    placeholder="VD: Sửa lại giọng văn nghiêm túc hơn..."
                    className="flex-1 bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-indigo-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleRefineOutline()}
                />
                <Button 
                    variant="secondary" 
                    onClick={handleRefineOutline}
                    disabled={isRefiningOutline || isGeneratingOutline || isUpdatingOutline || !settings.outline}
                    isLoading={isRefiningOutline}
                    className="!py-1 text-xs"
                >
                    Sửa
                </Button>
            </div>
        </div>
      </section>

      {/* 4. Author Note */}
      <section className="space-y-4">
          <h3 className="text-lg font-bold text-red-400 border-b border-slate-700 pb-2 flex items-center gap-2">
              4. Lưu ý & Chỉ đạo đặc biệt (Quan trọng)
          </h3>
          <div className="bg-red-900/10 p-4 rounded-lg border border-red-500/30">
              <p className="text-sm text-slate-300 mb-2">
                  Những lưu ý này sẽ được AI tuân thủ nghiêm ngặt trong suốt quá trình tạo thế giới, kịch bản và viết chương.
              </p>
              <FileTextarea 
                  label="Nội dung lưu ý"
                  value={settings.authorNote}
                  onChange={(val) => handleChange('authorNote', val)}
                  placeholder="VD: Không được buff bẩn, nhân vật chính phải lạnh lùng, không được dùng teencode..."
                  rows={4}
              />
          </div>
      </section>

      <div className="pt-4 border-t border-slate-700">
         <Button onClick={onStartWriting} className="w-full py-4 text-lg shadow-indigo-500/40">
            BẮT ĐẦU VIẾT TRUYỆN
         </Button>
      </div>
    </div>
  );
};