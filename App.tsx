
import React, { useState, useRef, useEffect } from 'react';
import { Search, Building2, Briefcase, Sparkles, AlertCircle, Loader2, MapPin, Calendar, ArrowUpDown, Bookmark as BookmarkIcon, ArrowLeft } from 'lucide-react';
import { conductResearch } from './services/gemini';
import { ResearchMode, ResearchResult, SearchState, JobFilters, Bookmark } from './types';
import { ResultCard, SourcesList } from './components/ResultCard';

const App: React.FC = () => {
  const [mode, setMode] = useState<ResearchMode>(ResearchMode.COMPANY);
  const [view, setView] = useState<'search' | 'saved'>('search');
  const [state, setState] = useState<SearchState>({
    query: '',
    isSearching: false,
    result: null,
    error: null,
  });
  
  const [jobFilters, setJobFilters] = useState<JobFilters>({
    datePosted: 'any',
    sortBy: 'relevance'
  });

  const [savedItems, setSavedItems] = useState<Bookmark[]>(() => {
    try {
      const saved = localStorage.getItem('jobscout_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load bookmarks", e);
      return [];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('jobscout_bookmarks', JSON.stringify(savedItems));
  }, [savedItems]);

  const toggleBookmark = (title: string, content: string, type: 'company' | 'job' | 'job_search', context: string) => {
    const existingIndex = savedItems.findIndex(item => item.title === title && item.content === content);
    
    if (existingIndex >= 0) {
      setSavedItems(prev => prev.filter((_, idx) => idx !== existingIndex));
    } else {
      const newItem: Bookmark = {
        id: Date.now().toString() + Math.random().toString(36).substring(2),
        title,
        content,
        type,
        context,
        createdAt: Date.now()
      };
      setSavedItems(prev => [newItem, ...prev]);
    }
  };

  const isBookmarked = (title: string, content: string) => {
    return savedItems.some(item => item.title === title && item.content === content);
  };

  const performSearch = async (searchQuery: string, searchMode: ResearchMode, filters: JobFilters) => {
    if (!searchQuery.trim()) return;

    setState(prev => ({ ...prev, isSearching: true, error: null, result: null }));
    setView('search'); // Ensure we are in search view

    try {
      const result = await conductResearch(
        searchQuery, 
        searchMode, 
        searchMode === ResearchMode.JOB_SEARCH ? filters : undefined
      );
      setState(prev => ({ ...prev, isSearching: false, result }));
    } catch (error: any) {
      setState(prev => ({ ...prev, isSearching: false, error: error.message }));
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(state.query, mode, jobFilters);
  };

  const handleFilterChange = (key: keyof JobFilters, value: any) => {
    const newFilters = { ...jobFilters, [key]: value };
    setJobFilters(newFilters);
    
    // Do NOT trigger API search if only sorting is changed (client-side sort)
    if (key === 'sortBy') return;

    // Auto-trigger search for other filters if user has already typed a query
    if (state.query && mode === ResearchMode.JOB_SEARCH) {
      performSearch(state.query, mode, newFilters);
    }
  };

  const parseSections = (markdown: string) => {
    const parts = markdown.split(/(?=## )/g);
    return parts.filter(p => p.trim().startsWith('##'));
  };

  // Helper to parse "Posted X hours ago" into minutes for sorting
  const parsePostedTime = (text: string): number => {
    const lower = text.toLowerCase();
    if (lower.includes('just now') || lower.includes('moment')) return 0;
    
    const match = lower.match(/(\d+)\s+(minute|hour|day|week|month)/);
    if (!match) return 999999; // Unknown/old

    const val = parseInt(match[1]);
    const unit = match[2];

    if (unit.startsWith('minute')) return val;
    if (unit.startsWith('hour')) return val * 60;
    if (unit.startsWith('day')) return val * 60 * 24;
    if (unit.startsWith('week')) return val * 60 * 24 * 7;
    if (unit.startsWith('month')) return val * 60 * 24 * 30;
    return 999999;
  };

  const getSortedSections = () => {
    if (!state.result) return [];
    
    const rawSections = parseSections(state.result.markdown);
    
    // Only sort if we are in job search mode and "date" is selected
    if (state.result.type === 'job_search' && jobFilters.sortBy === 'date') {
      return [...rawSections].sort((a, b) => {
        // Extract posted time from text using regex looking for "Posted:"
        const extractTime = (content: string) => {
          const match = content.match(/\*\s*Posted:?\s*\*\*\s*(.*?)\n/i) || content.match(/\*\s*Posted:?\s*(.*?)\n/i);
          return match ? match[1] : '';
        };

        const timeA = parsePostedTime(extractTime(a));
        const timeB = parsePostedTime(extractTime(b));
        
        return timeA - timeB;
      });
    }

    return rawSections;
  };

  const sections = getSortedSections();

  const getPlaceholder = () => {
    switch(mode) {
      case ResearchMode.COMPANY: return "Enter company name (e.g. Google, Anthropic)...";
      case ResearchMode.JOB: return "Enter job title (e.g. Senior Frontend Engineer)...";
      case ResearchMode.JOB_SEARCH: return "Enter job and location (e.g. React Dev in London)...";
      default: return "Search...";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer" 
            onClick={() => setView('search')}
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight hidden sm:block">JobScout AI</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setView(view === 'saved' ? 'search' : 'saved')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === 'saved' 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookmarkIcon className={`w-4 h-4 ${view === 'saved' ? 'fill-current' : ''}`} />
              Saved Items
              {savedItems.length > 0 && (
                <span className="bg-blue-600 text-white text-xs py-0.5 px-2 rounded-full">
                  {savedItems.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-8 pb-16">
        
        {view === 'saved' ? (
          // Saved Items View
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="flex items-center gap-4 mb-8">
               <button 
                 onClick={() => setView('search')}
                 className="p-2 hover:bg-slate-200 rounded-full transition-colors"
               >
                 <ArrowLeft className="w-5 h-5 text-slate-600" />
               </button>
               <div>
                 <h2 className="text-2xl font-bold text-slate-900">Saved Research</h2>
                 <p className="text-slate-500">Your bookmarked jobs and company profiles</p>
               </div>
             </div>

             {savedItems.length === 0 ? (
               <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
                 <BookmarkIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                 <h3 className="text-lg font-medium text-slate-900">No saved items yet</h3>
                 <p className="text-slate-500 mb-6">Bookmark interesting jobs or research to view them here.</p>
                 <button 
                   onClick={() => setView('search')}
                   className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                 >
                   Start Researching
                 </button>
               </div>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {savedItems.map((item) => (
                   <div key={item.id} className="h-full">
                     <ResultCard
                       title={item.title}
                       content={item.content}
                       type={item.type}
                       context={item.context}
                       isBookmarked={true}
                       onBookmark={() => toggleBookmark(item.title, item.content, item.type, item.context)}
                     />
                   </div>
                 ))}
               </div>
             )}
          </div>
        ) : (
          // Search View
          <>
            <div className={`transition-all duration-500 ease-in-out flex flex-col items-center ${state.result ? 'mb-8' : 'min-h-[60vh] justify-center'}`}>
              {!state.result && !state.isSearching && (
                 <div className="text-center mb-10 max-w-2xl mx-auto">
                    <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 leading-tight">
                      Discover your next <br/>
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                        career opportunity
                      </span>
                    </h2>
                    <p className="text-lg text-slate-600 mb-8">
                      Deep-dive into companies and job roles with AI-powered insights, real-time news, and market analysis.
                    </p>
                 </div>
              )}

              <div className="w-full max-w-3xl">
                {/* Tabs */}
                <div className="flex p-1 bg-slate-200/60 rounded-xl w-fit mx-auto mb-6 flex-wrap justify-center">
                  <button
                    onClick={() => setMode(ResearchMode.COMPANY)}
                    className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                      mode === ResearchMode.COMPANY
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    Company Research
                  </button>
                  <button
                    onClick={() => setMode(ResearchMode.JOB)}
                    className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                      mode === ResearchMode.JOB
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    <Briefcase className="w-4 h-4" />
                    Job Analysis
                  </button>
                  <button
                    onClick={() => setMode(ResearchMode.JOB_SEARCH)}
                    className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                      mode === ResearchMode.JOB_SEARCH
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                    Find Jobs
                  </button>
                </div>

                {/* Search Input Box */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-2">
                  <form onSubmit={handleSearch} className="relative group mb-0">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <Search className={`w-5 h-5 ${state.isSearching ? 'text-blue-500 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                      <input
                        ref={inputRef}
                        type="text"
                        value={state.query}
                        onChange={(e) => setState(prev => ({ ...prev, query: e.target.value }))}
                        placeholder={getPlaceholder()}
                        className="w-full pl-12 pr-32 py-4 bg-transparent text-lg text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        disabled={state.isSearching}
                      />
                      <button 
                        type="submit" 
                        disabled={state.isSearching || !state.query.trim()}
                        className="absolute right-2 top-2 bottom-2 px-6 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-medium rounded-xl transition-colors"
                      >
                        {state.isSearching ? 'Searching...' : 'Search'}
                      </button>
                    </div>
                  </form>

                  {/* Filters for Job Search */}
                  {mode === ResearchMode.JOB_SEARCH && (
                    <div className="border-t border-slate-100 mt-2 pt-2 px-4 pb-2 flex flex-wrap gap-4 items-center animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="font-medium">Posted:</span>
                        <select 
                          value={jobFilters.datePosted}
                          onChange={(e) => handleFilterChange('datePosted', e.target.value)}
                          className="bg-slate-50 border-none text-slate-700 font-medium text-sm rounded-md py-1 pr-8 pl-2 focus:ring-0 focus:bg-slate-100 cursor-pointer hover:bg-slate-100 transition-colors"
                        >
                          <option value="any">Any time</option>
                          <option value="today">Past 24 hours</option>
                          <option value="3days">Past 3 days</option>
                          <option value="week">Past week</option>
                          <option value="month">Past month</option>
                        </select>
                      </div>

                      <div className="w-px h-4 bg-slate-200 hidden sm:block"></div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <ArrowUpDown className="w-4 h-4 text-slate-400" />
                        <span className="font-medium">Sort by:</span>
                        <select 
                          value={jobFilters.sortBy}
                          onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                          className="bg-slate-50 border-none text-slate-700 font-medium text-sm rounded-md py-1 pr-8 pl-2 focus:ring-0 focus:bg-slate-100 cursor-pointer hover:bg-slate-100 transition-colors"
                        >
                          <option value="relevance">Relevance</option>
                          <option value="date">Date (Newest)</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Loading State */}
            {state.isSearching && (
              <div className="flex flex-col items-center justify-center py-20">
                 <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
                 <p className="text-slate-600 font-medium animate-pulse">Gathering intelligence from the web...</p>
              </div>
            )}

            {/* Error State */}
            {state.error && (
              <div className="max-w-3xl mx-auto mt-8 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{state.error}</p>
              </div>
            )}

            {/* Results Grid */}
            {state.result && !state.isSearching && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                <div className={`grid ${state.result.type === 'job_search' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-6`}>
                  {sections.map((section, idx) => {
                    // Extract title
                    const match = section.match(/^##\s+(.*)/);
                    const title = match ? match[1] : 'Section';
                    
                    // For regular research, first card spans full width
                    const isFullWidth = idx === 0 && state.result?.type !== 'job_search'; 
                    
                    return (
                      <div key={idx} className={`${isFullWidth ? 'md:col-span-2' : ''}`}>
                        <ResultCard 
                          title={title} 
                          content={section} 
                          type={state.result!.type}
                          context={state.query} // Pass current search query as context
                          isBookmarked={isBookmarked(title, section)}
                          onBookmark={() => toggleBookmark(title, section, state.result!.type, state.query)}
                        />
                      </div>
                    );
                  })}
                </div>
                
                {/* Sources Footer */}
                <SourcesList sources={state.result.sources} />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
