
import React, { useState, useRef } from 'react';
import { Camera, Upload, Wand2, RefreshCw, CheckCircle2, AlertCircle, LayoutGrid, Trash2, Download, Users, User, X, Maximize2, Plus, ImagePlus, ShieldCheck, Fingerprint, Info, Target, Sparkles, Lock } from 'lucide-react';
import { generateFaceVariations, generateGroupPhoto } from './services/geminiService';
import { GeneratedResult, AppState, AppMode } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    mode: 'solo',
    sourceImage: null,
    sourceImages: [null, null, null, null], 
    prompt: '',
    results: [],
    selectedResult: null,
    isGenerating: false,
    progress: 0,
    error: null,
  });

  const bulkInputRef = useRef<HTMLInputElement>(null);

  const handleSoloImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setState(prev => ({ ...prev, sourceImage: reader.result as string, error: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGroupImageUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImages = [...state.sourceImages];
        newImages[index] = reader.result as string;
        setState(prev => ({ ...prev, sourceImages: newImages, error: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    const loaders = imageFiles.slice(0, 10).map(file => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });

    const base64Results = await Promise.all(loaders);
    
    setState(prev => {
      const existingImages = prev.sourceImages.filter(img => img !== null);
      const combined = [...existingImages, ...base64Results].slice(0, 10);
      while (combined.length < 4) {
        combined.push(null);
      }
      return { ...prev, sourceImages: combined, error: null };
    });
    
    if (e.target) e.target.value = '';
  };

  const handleGenerate = async () => {
    const { mode, sourceImage, sourceImages, prompt } = state;

    if (mode === 'solo' && !sourceImage) {
      setState(prev => ({ ...prev, error: 'يرجى رفع صورة أولاً لكي نتمكن من استنساخ ملامحك.' }));
      return;
    }

    const activeGroupImages = sourceImages.filter(img => img !== null) as string[];
    if (mode === 'group' && activeGroupImages.length < 2) {
      setState(prev => ({ ...prev, error: 'عملية الدمج الجماعي تتطلب صورتين لشخصين مختلفين على الأقل.' }));
      return;
    }

    setState(prev => ({ 
      ...prev, 
      isGenerating: true, 
      progress: 0, 
      results: [], 
      error: null 
    }));

    try {
      const iterations = mode === 'group' ? 2 : 4;
      
      for (let i = 0; i < iterations; i++) {
        let imageUrl = '';
        if (mode === 'solo' && sourceImage) {
          imageUrl = await generateFaceVariations(sourceImage, prompt);
        } else if (mode === 'group') {
          imageUrl = await generateGroupPhoto(activeGroupImages, prompt);
        }
        
        const result: GeneratedResult = {
          id: Math.random().toString(36).substr(2, 9),
          url: imageUrl,
          timestamp: Date.now()
        };
        
        setState(prev => ({ 
          ...prev, 
          results: [...prev.results, result],
          progress: ((i + 1) / iterations) * 100 
        }));
      }
      setState(prev => ({ ...prev, isGenerating: false }));
    } catch (err: any) {
      console.error("App Generation Error:", err);
      setState(prev => ({ 
        ...prev, 
        isGenerating: false, 
        error: err.message || 'فشل النظام في مطابقة الوجوه الأصلية. يرجى تجربة صور أكثر وضوحاً.' 
      }));
    }
  };

  const openPreview = (result: GeneratedResult) => {
    setState(prev => ({ ...prev, selectedResult: result }));
  };

  const closePreview = () => {
    setState(prev => ({ ...prev, selectedResult: null }));
  };

  const addImageSlot = () => {
    if (state.sourceImages.length < 10) {
      setState(prev => ({ ...prev, sourceImages: [...prev.sourceImages, null] }));
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 p-4 md:p-8 selection:bg-indigo-500/30">
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-12 text-center">
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className="bg-indigo-600 p-4 rounded-3xl shadow-[0_0_30px_-5px_rgba(79,70,229,0.6)]">
            <Lock className="w-10 h-10 text-white animate-pulse" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
            FaceClone Pro
          </h1>
        </div>
        <div className="flex flex-col items-center gap-4 mb-6">
           <div className="flex items-center gap-3 bg-indigo-500/10 text-indigo-400 px-6 py-2 rounded-full border border-indigo-500/30 text-sm font-black tracking-widest uppercase">
             <ShieldCheck className="w-5 h-5" />
             نظام استنساخ الأصول الثابتة (Identity Locked)
           </div>
           <p className="text-slate-400 text-xl max-w-2xl mx-auto font-light leading-relaxed">
             نقوم بدمج الوجوه الأصلية المرفوعة دون تعديل ملامحها. يتم استنساخ الهوية بنسبة 100% مع تغيير البيئة والملابس فقط.
           </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex justify-center mt-10">
          <div className="bg-slate-900/60 p-2 rounded-[2rem] border border-slate-800/50 flex items-center gap-2 shadow-2xl backdrop-blur-xl">
            <button 
              onClick={() => setState(p => ({...p, mode: 'solo', results: [], error: null}))}
              className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.5rem] font-bold transition-all duration-500 ${state.mode === 'solo' ? 'bg-indigo-600 text-white shadow-[0_10px_20px_-5px_rgba(79,70,229,0.4)]' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'}`}
            >
              <User className="w-5 h-5" />
              استنساخ فردي
            </button>
            <button 
              onClick={() => setState(p => ({...p, mode: 'group', results: [], error: null}))}
              className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.5rem] font-bold transition-all duration-500 ${state.mode === 'group' ? 'bg-purple-600 text-white shadow-[0_10px_20px_-5px_rgba(147,51,234,0.4)]' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'}`}
            >
              <Users className="w-5 h-5" />
              دمج الوجوه الأصلية
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Controls Panel */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bg-slate-900/40 border border-slate-800/60 rounded-[2.5rem] p-8 backdrop-blur-md shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-indigo-600/10 transition-colors" />
            
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold flex items-center gap-3 text-white">
                <Upload className="w-6 h-6 text-indigo-400" />
                {state.mode === 'solo' ? 'الصورة المصدر' : 'الأصول المرفوعة (الوجوه)'}
              </h2>
              {state.mode === 'group' && (
                <div className="flex items-center gap-2">
                  <input type="file" multiple accept="image/*" onChange={handleBulkUpload} className="hidden" ref={bulkInputRef} />
                  <button 
                    onClick={() => bulkInputRef.current?.click()}
                    className="flex items-center gap-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 px-4 py-2 rounded-2xl border border-indigo-600/20 text-xs font-bold transition-all"
                  >
                    <ImagePlus className="w-4 h-4" />
                    رفع سريع
                  </button>
                </div>
              )}
            </div>
            
            {state.mode === 'solo' ? (
              <div className="relative group/upload">
                <input type="file" accept="image/*" onChange={handleSoloImageUpload} className="hidden" id="solo-upload" />
                <label
                  htmlFor="solo-upload"
                  className={`flex flex-col items-center justify-center w-full h-80 border-2 border-dashed rounded-[2rem] cursor-pointer transition-all duration-500 ${state.sourceImage ? 'border-indigo-500/50 bg-indigo-500/5 shadow-inner' : 'border-slate-700 hover:border-indigo-500/50 bg-slate-800/30'}`}
                >
                  {state.sourceImage ? (
                    <img src={state.sourceImage} alt="Source" className="w-full h-full object-cover rounded-[1.8rem]" />
                  ) : (
                    <div className="flex flex-col items-center text-slate-500 p-8 text-center">
                      <div className="bg-slate-800 p-5 rounded-full mb-6 group-hover/upload:scale-110 group-hover/upload:bg-indigo-600/10 transition-all duration-500">
                        <Camera className="w-12 h-12 opacity-50 text-indigo-400" />
                      </div>
                      <p className="font-bold text-lg text-slate-300">ارفع وجه الشخص</p>
                      <p className="text-sm mt-2 opacity-50">سيتم نقل الملامح بدقة 100%</p>
                    </div>
                  )}
                </label>
                {state.sourceImage && (
                  <button onClick={() => setState(p => ({...p, sourceImage: null}))} className="absolute top-4 right-4 p-3 bg-red-500 hover:bg-red-600 rounded-2xl transition-all shadow-xl hover:rotate-90"><Trash2 className="w-5 h-5 text-white" /></button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {state.sourceImages.map((img, idx) => (
                  <div key={idx} className="relative aspect-square group/item">
                    <input type="file" accept="image/*" onChange={(e) => handleGroupImageUpload(idx, e)} className="hidden" id={`group-upload-${idx}`} />
                    <label
                      htmlFor={`group-upload-${idx}`}
                      className={`flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-500 ${img ? 'border-purple-500/50 bg-purple-500/5' : 'border-slate-700 hover:border-purple-500/50 bg-slate-800/30'}`}
                    >
                      {img ? (
                        <img src={img} alt={`Asset ${idx+1}`} className="w-full h-full object-cover rounded-2xl" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-500 text-center p-2">
                          <Camera className="w-6 h-6 mb-2 opacity-30" />
                          <span className="text-xs font-bold opacity-50">الشخص {idx+1}</span>
                        </div>
                      )}
                    </label>
                    {img && (
                      <button 
                        onClick={() => {
                          const newImgs = [...state.sourceImages];
                          newImgs[idx] = null;
                          setState(p => ({...p, sourceImages: newImgs}));
                        }} 
                        className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 rounded-xl transition-all shadow-lg opacity-0 group-hover/item:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-white" />
                      </button>
                    )}
                  </div>
                ))}
                {state.sourceImages.length < 10 && (
                  <button 
                    onClick={addImageSlot}
                    className="aspect-square border-2 border-dashed border-slate-700 bg-slate-800/20 rounded-2xl flex flex-col items-center justify-center text-slate-500 hover:bg-slate-800/50 transition-all gap-2"
                  >
                    <Plus className="w-8 h-8 opacity-30" />
                    <span className="text-[10px] font-black">إضافة شخص</span>
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="bg-slate-900/40 border border-slate-800/60 rounded-[2.5rem] p-8 backdrop-blur-md shadow-2xl">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-white">
              <Sparkles className="w-6 h-6 text-purple-400" />
              تغيير الملابس والخلفية
            </h2>
            <textarea
              placeholder="صف الملابس أو المكان الجديد... (مثلاً: يرتدون ملابس شتوية في الثلج، ببدلات رسمية في المكتب)..."
              value={state.prompt}
              onChange={(e) => setState(prev => ({ ...prev, prompt: e.target.value }))}
              className="w-full h-36 bg-slate-950/50 border border-slate-800 rounded-3xl p-6 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all resize-none shadow-inner leading-relaxed"
            />
          </section>

          <button
            onClick={handleGenerate}
            disabled={state.isGenerating}
            className={`
              w-full py-6 rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 transition-all duration-500 shadow-2xl
              ${state.isGenerating 
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed' 
                : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:scale-[1.02] hover:shadow-[0_20px_40px_-10px_rgba(79,70,229,0.5)] text-white active:scale-95'
              }
            `}
          >
            {state.isGenerating ? (
              <>
                <RefreshCw className="w-8 h-8 animate-spin" />
                جاري مطابقة الأصول الثابتة...
              </>
            ) : (
              <>
                <Lock className="w-8 h-8" />
                {state.mode === 'solo' ? 'استنساخ الوجه الأصلي' : 'دمج الوجوه الأصلية (مطابقة 100%)'}
              </>
            )}
          </button>

          {state.error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-3xl flex flex-col gap-4 animate-in fade-in slide-in-from-top-4">
              <div className="flex items-start gap-4">
                <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
                <p className="text-sm font-bold leading-relaxed">{state.error}</p>
              </div>
              <div className="bg-slate-950/40 p-4 rounded-2xl flex items-start gap-3">
                 <Target className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                 <p className="text-[11px] text-slate-400">تنبيه: نستخدم الآن وضع "Identity Lock" الصارم الذي يمنع توليد وجوه جديدة. إذا كانت صورك الأصلية غير واضحة، قد تفشل العملية.</p>
              </div>
            </div>
          )}
        </div>

        {/* Results Gallery */}
        <div className="lg:col-span-7">
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-[3rem] p-10 min-h-[750px] backdrop-blur-md shadow-2xl overflow-hidden relative">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-12 gap-6">
              <h2 className="text-3xl font-black flex items-center gap-4 text-white">
                <LayoutGrid className="w-8 h-8 text-indigo-400" />
                المعرض المستنسخ
              </h2>
              <div className="flex items-center gap-3 bg-green-500/10 text-green-400 px-6 py-2.5 rounded-full border border-green-500/20 text-xs font-black uppercase tracking-widest">
                <Lock className="w-5 h-5" />
                FIXED IDENTITY LOCK
              </div>
            </div>

            {state.results.length === 0 && !state.isGenerating ? (
              <div className="flex flex-col items-center justify-center h-[550px] text-slate-700 border-4 border-dashed border-slate-800/30 rounded-[3rem] bg-slate-950/20 group">
                <Fingerprint className="w-24 h-24 opacity-5 mb-8 group-hover:scale-110 transition-transform duration-700 text-indigo-500" />
                <p className="text-2xl font-bold text-slate-500">ارفع الصور الأصلية للبدء</p>
                <p className="text-sm mt-4 max-w-sm text-center opacity-40 leading-relaxed px-8 font-medium italic">
                  "النظام الآن يعمل بوضع المطابقة الرقمية الصارمة. يتم نقل ملامحك الأصلية كما هي تماماً إلى الصورة النهائية."
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {state.results.map((result) => (
                  <div 
                    key={result.id} 
                    onClick={() => openPreview(result)}
                    className="group relative aspect-[3/4] bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-800 hover:border-indigo-500/50 transition-all duration-700 shadow-3xl cursor-zoom-in"
                  >
                    <img src={result.url} alt="Result" className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-700 flex items-end p-10">
                      <div className="flex flex-col gap-5 w-full translate-y-8 group-hover:translate-y-0 transition-all duration-700">
                         <div className="flex items-center gap-3 text-green-400 text-sm font-black">
                            <ShieldCheck className="w-6 h-6" />
                            استنساخ مطابق للأصل
                         </div>
                        <div className="bg-white text-black w-full py-5 rounded-2xl transition-all flex items-center justify-center gap-3 font-black shadow-2xl hover:bg-indigo-50">
                          <Maximize2 className="w-6 h-6" />
                          معاينة النتيجة
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {state.isGenerating && Array.from({ length: (state.mode === 'group' ? 2 : 4) - state.results.length }).map((_, i) => (
                  <div key={`skeleton-${i}`} className="aspect-[3/4] bg-slate-950/80 rounded-[2.5rem] border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-500/10 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
                    <div className="bg-indigo-600/10 p-8 rounded-full mb-8 relative">
                       <Lock className="w-12 h-12 text-indigo-500 animate-pulse" />
                    </div>
                    <span className="text-slate-200 font-black text-lg tracking-tight">نقل الملامح الأصلية...</span>
                    <p className="text-slate-600 text-xs mt-3 font-bold uppercase tracking-widest">تحقيق مطابقة الهوية 1:1</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Image Preview Modal */}
      {state.selectedResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-500">
          <div className="absolute inset-0 bg-black/95 backdrop-blur-3xl" onClick={closePreview} />
          <div className="relative bg-slate-900 border border-slate-800 rounded-[3.5rem] overflow-hidden max-w-6xl w-full max-h-full flex flex-col shadow-[0_0_100px_-20px_rgba(0,0,0,1)] animate-in zoom-in duration-500">
            {/* Modal Header */}
            <div className="p-10 border-b border-slate-800 flex items-center justify-between bg-slate-950/40 backdrop-blur-xl">
              <div className="flex items-center gap-6">
                <div className="bg-green-500/10 p-4 rounded-3xl border border-green-500/20">
                  <ShieldCheck className="w-8 h-8 text-green-500" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-white">النتيجة المستنسخة</h3>
                  <p className="text-lg text-slate-500 mt-1 font-medium">
                    تم استنساخ الوجوه الأصلية بنسبة 100%
                  </p>
                </div>
              </div>
              <button onClick={closePreview} className="p-5 hover:bg-red-500/10 rounded-[2rem] transition-all text-slate-500 hover:text-red-500 bg-slate-950/50">
                <X className="w-8 h-8" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-8 md:p-12 flex items-center justify-center bg-black/50 shadow-inner">
              <img src={state.selectedResult.url} alt="Preview" className="max-w-full max-h-[60vh] object-contain rounded-3xl shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)] border border-white/5" />
            </div>

            {/* Modal Footer */}
            <div className="p-10 border-t border-slate-800 bg-slate-950/40 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="text-slate-500 text-sm font-bold bg-slate-950/80 px-8 py-3 rounded-full border border-slate-800 shadow-inner">
                تاريخ الاستنساخ: {new Date(state.selectedResult.timestamp).toLocaleString('ar-EG')}
              </div>
              <div className="flex items-center gap-6 w-full md:w-auto">
                <button onClick={closePreview} className="flex-1 md:flex-none px-12 py-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all font-black border border-slate-700 active:scale-95">
                  إغلاق
                </button>
                <a 
                  href={state.selectedResult.url} 
                  download={`faceclone-original-${state.selectedResult.id}.png`}
                  className="flex-1 md:flex-none px-12 py-5 rounded-2xl bg-white hover:bg-indigo-50 text-black font-black flex items-center justify-center gap-4 shadow-2xl transition-all active:scale-95"
                >
                  <Download className="w-7 h-7" />
                  حفظ بجودة 8K
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="max-w-6xl mx-auto mt-24 py-12 border-t border-slate-900/50 flex flex-col md:flex-row justify-between items-center text-slate-600 text-sm gap-8">
        <div className="flex items-center gap-6">
           <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-green-500/50 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              <p className="font-black text-slate-400 tracking-tighter text-base">HARD IDENTITY CLONE v3.1</p>
           </div>
           <div className="w-px h-6 bg-slate-800" />
           <p className="font-medium">دمج الأصول الأصلية دون توليد عشوائي للوجوه</p>
        </div>
        <div className="flex items-center gap-10 bg-slate-900/20 px-10 py-4 rounded-full border border-slate-900/50 backdrop-blur-sm">
          <span className="flex items-center gap-3 text-xs font-bold text-slate-400"><Lock className="w-5 h-5 text-indigo-500" /> مطابقة 100%</span>
          <span className="flex items-center gap-3 text-xs font-bold text-slate-400"><CheckCircle2 className="w-5 h-5 text-indigo-500" /> جودة 8K</span>
          <span className="flex items-center gap-3 text-xs font-bold text-slate-400"><ShieldCheck className="w-5 h-5 text-indigo-500" /> أمان الهوية</span>
        </div>
      </footer>

      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
        body {
          background-color: #020617;
          background-image: 
            radial-gradient(at 0% 0%, rgba(79, 70, 229, 0.05) 0px, transparent 50%),
            radial-gradient(at 100% 100%, rgba(147, 51, 234, 0.05) 0px, transparent 50%);
          overflow-x: hidden;
        }
        .animate-in {
          animation: animate-in 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes animate-in {
          from { opacity: 0; transform: scale(0.95) translateY(20px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        ::-webkit-scrollbar {
          width: 10px;
        }
        ::-webkit-scrollbar-track {
          background: #020617;
        }
        ::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 5px;
          border: 2px solid #020617;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
};

export default App;
