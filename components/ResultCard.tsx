import React, { useState } from 'react';
import { 
  Briefcase, 
  Building2, 
  Newspaper, 
  Users, 
  Target, 
  TrendingUp, 
  HelpCircle,
  Award,
  Link as LinkIcon,
  MapPin,
  Clock,
  DollarSign,
  Bookmark,
  Copy,
  Check
} from 'lucide-react';

interface ResultCardProps {
  title: string;
  content: string;
  type: 'company' | 'job' | 'job_search';
  context?: string;
  isBookmarked?: boolean;
  onBookmark?: () => void;
}

// Helper to clean up the content (remove ## headers if present in the split text)
const cleanContent = (text: string) => {
  return text.replace(/^##\s+.*\n/, '').trim();
};

const getIconForSection = (title: string, type: 'company' | 'job' | 'job_search') => {
  const t = title.toLowerCase();
  
  // Specific icon for job search results
  if (type === 'job_search') {
    return <Briefcase className="w-5 h-5 text-blue-600" />;
  }

  if (t.includes('news') || t.includes('developments')) return <Newspaper className="w-5 h-5 text-blue-500" />;
  if (t.includes('culture') || t.includes('values')) return <Users className="w-5 h-5 text-purple-500" />;
  if (t.includes('products') || t.includes('services')) return <Target className="w-5 h-5 text-green-500" />;
  if (t.includes('summary') || t.includes('overview')) return <Building2 className="w-5 h-5 text-indigo-500" />;
  if (t.includes('interview') || t.includes('questions')) return <HelpCircle className="w-5 h-5 text-orange-500" />;
  if (t.includes('salary') || t.includes('market')) return <TrendingUp className="w-5 h-5 text-emerald-500" />;
  if (t.includes('growth') || t.includes('path')) return <TrendingUp className="w-5 h-5 text-cyan-500" />;
  if (t.includes('skills') || t.includes('responsibilities')) return <Award className="w-5 h-5 text-rose-500" />;
  
  return <Briefcase className="w-5 h-5 text-gray-500" />;
};

const MarkdownText: React.FC<{ text: string }> = ({ text }) => {
  // Simple custom renderer for the content
  // Handles bullet points, bold text, and paragraphs
  const lines = text.split('\n');
  
  return (
    <div className="space-y-2 text-gray-700 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-2" />;
        
        // Headers (###)
        if (trimmed.startsWith('###')) {
           return <h3 key={i} className="text-lg font-semibold text-gray-900 mt-4 mb-2">{trimmed.replace(/^###\s*/, '')}</h3>;
        }

        // Bullet points
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const content = trimmed.substring(2);
          const parts = content.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g);
          
          return (
            <div key={i} className="flex items-start gap-2 ml-1">
              <span className="mt-2 w-1.5 h-1.5 bg-blue-400 rounded-full flex-shrink-0" />
              <p className="text-sm md:text-base">
                 {parts.map((part, idx) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={idx} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>;
                  }
                  // Simple link parsing for markdown [Text](url)
                  const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
                  if (linkMatch) {
                    return (
                      <a 
                        key={idx} 
                        href={linkMatch[2]} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
                      >
                        {linkMatch[1]}
                      </a>
                    );
                  }
                  return part;
                })}
              </p>
            </div>
          );
        }

        // Normal text parsing
        const parts = trimmed.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g);
        return (
          <p key={i} className="text-sm md:text-base">
            {parts.map((part, idx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={idx} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>;
              }
               // Simple link parsing for markdown [Text](url)
               const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
               if (linkMatch) {
                 return (
                   <a 
                     key={idx} 
                     href={linkMatch[2]} 
                     target="_blank" 
                     rel="noopener noreferrer"
                     className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
                   >
                     {linkMatch[1]}
                   </a>
                 );
               }
              return part;
            })}
          </p>
        );
      })}
    </div>
  );
};

export const ResultCard: React.FC<ResultCardProps> = ({ title, content, type, context, isBookmarked, onBookmark }) => {
  const [isCopied, setIsCopied] = useState(false);

  const displayTitle = title.replace(/^##\s*/, '').trim();

  const handleCopy = async () => {
    try {
      const textToCopy = `${displayTitle}\n\n${cleanContent(content)}`;
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow duration-300 h-full flex flex-col">
      <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {getIconForSection(title, type)}
          <div className="flex flex-col">
            <h2 className="font-semibold text-slate-800 text-lg leading-snug">{displayTitle}</h2>
            {context && (
              <span className="text-xs text-slate-500 font-medium">Research: {context}</span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCopy();
            }}
            className="p-2 rounded-full transition-all duration-200 bg-transparent text-slate-400 hover:bg-slate-200 hover:text-slate-600"
            title="Copy to clipboard"
          >
            {isCopied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
          </button>

          {onBookmark && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onBookmark();
              }}
              className={`p-2 rounded-full transition-all duration-200 ${
                isBookmarked 
                  ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
                  : 'bg-transparent text-slate-400 hover:bg-slate-200 hover:text-slate-600'
              }`}
              title={isBookmarked ? "Remove from saved" : "Save for later"}
            >
              <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>
      <div className="p-6 flex-grow">
        <MarkdownText text={cleanContent(content)} />
      </div>
    </div>
  );
};

interface SourcesProps {
  sources: { title: string; url: string }[];
}

export const SourcesList: React.FC<SourcesProps> = ({ sources }) => {
  if (sources.length === 0) return null;

  return (
    <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 mt-8">
      <div className="flex items-center gap-2 mb-4">
        <LinkIcon className="w-4 h-4 text-slate-500" />
        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Verified Sources</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, idx) => (
          <a
            key={idx}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-colors truncate max-w-[250px]"
            title={source.title}
          >
            <span className="truncate">{source.title}</span>
          </a>
        ))}
      </div>
    </div>
  );
};