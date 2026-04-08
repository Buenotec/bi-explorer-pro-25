
import React, { useState, useRef, useEffect } from 'react';
import { Report, ReportType, UserRole } from '../types';
import { Star, Shield, Lock, Globe, ExternalLink, MoreVertical, Edit2, Trash2, Share2, Info, TrendingUp, Hammer, Sparkles, Activity } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';

interface ReportCardProps {
  report: Report;
  onToggleFavorite: (id: string) => void;
}

export const ReportCard: React.FC<ReportCardProps> = React.memo(({ report, onToggleFavorite }) => {
  const { config, currentUser } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const isEmbedded = report.type === ReportType.EMBEDDED;
  const isAdmin = currentUser.role === UserRole.ADMIN;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = () => {
    const url = report.publicUrl || `${window.location.origin}/#/visualizar/${report.id}`;
    navigator.clipboard.writeText(url);
    alert('Link copiado para a área de transferência!');
    setShowMenu(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -12, scale: 1.02 }}
      className="group relative bg-white/40 dark:bg-slate-900/40 backdrop-blur-2xl rounded-[3rem] overflow-hidden border border-slate-200/50 dark:border-slate-800/50 shadow-2xl shadow-slate-200/10 dark:shadow-none transition-all duration-700 flex flex-col h-full"
    >
      <div className="relative h-60 overflow-hidden">
        <img 
          src={report.thumbnailUrl} 
          alt={report.name}
          className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] ${(report.isUnderDevelopment || report.isTesting) ? 'blur-[4px] grayscale-[0.5]' : ''}`}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        
        {/* Overlay gradient for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />

        {report.isUnderDevelopment && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
            <div className="relative">
              <div className="absolute -inset-8 bg-amber-500/30 rounded-full blur-3xl animate-pulse" />
              <div className="relative bg-amber-500/90 backdrop-blur-xl text-white px-10 py-5 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-1 border border-white/30 animate-bounce-slow">
                <div className="flex items-center gap-3">
                  <Hammer className="w-6 h-6 animate-hammer" />
                  <span className="text-sm font-black uppercase tracking-tighter">Under Work</span>
                </div>
                <p className="text-[9px] font-black opacity-70 uppercase tracking-[0.2em]">Aguarde novidades</p>
              </div>
            </div>
          </div>
        )}

        {report.isTesting && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
            <div className="relative">
              <div className="absolute -inset-8 bg-sky-500/30 rounded-full blur-3xl animate-pulse" />
              <div className="relative bg-sky-500/90 backdrop-blur-xl text-white px-10 py-5 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-1 border border-white/30 animate-bounce-slow">
                <div className="flex items-center gap-3">
                  <Activity className="w-6 h-6 animate-pulse" />
                  <span className="text-sm font-black uppercase tracking-tighter">Homologação</span>
                </div>
                <p className="text-[9px] font-black opacity-70 uppercase tracking-[0.2em]">Fase de Testes</p>
              </div>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-end p-10">
           <p className="text-sm text-white/90 line-clamp-3 mb-8 leading-relaxed font-medium transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">{report.description}</p>
           <button 
             onClick={(e) => { e.stopPropagation(); navigate(`/visualizar/${report.id}`); }}
             className="w-full py-5 text-white rounded-[1.5rem] text-xs font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all transform translate-y-8 group-hover:translate-y-0 shadow-2xl hover:brightness-110 active:scale-95"
             style={{ backgroundColor: config.primaryColor }}
           >
             Acessar Dados <ExternalLink className="w-4 h-4" />
           </button>
        </div>
        
        <div className="absolute top-6 left-6 flex gap-3">
          {isEmbedded ? (
            <span className="px-3 py-1.5 bg-emerald-500/20 backdrop-blur-xl text-emerald-400 text-[10px] font-black rounded-xl flex items-center gap-2 border border-emerald-500/30">
              <Lock className="w-3 h-3" /> SEGURO
            </span>
          ) : (
            <span className="px-3 py-1.5 bg-amber-500/20 backdrop-blur-xl text-amber-400 text-[10px] font-black rounded-xl flex items-center gap-2 border border-amber-500/30">
              <Globe className="w-3 h-3" /> PÚBLICO
            </span>
          )}
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(report.id); }}
          className="absolute top-6 right-6 p-3 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl transition-all z-10 border border-white/10 group/fav"
        >
          <Star className={`w-5 h-5 transition-all ${report.isFavorite ? 'fill-amber-400 text-amber-400 scale-110' : 'text-white group-hover:scale-110'}`} />
        </button>
      </div>

      <div className="p-8 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-4 mb-6 relative">
          <div className="flex-1 min-w-0">
            <h3 className="font-black text-slate-900 dark:text-white truncate text-xl leading-tight group-hover:text-indigo-500 transition-colors duration-300">
              {report.name}
            </h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-2">{report.category}</p>
          </div>
          <div className="relative" ref={menuRef}>
            <button 
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
              className="text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-90"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            <AnimatePresence>
              {showMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute right-0 mt-3 w-56 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 z-[100] overflow-hidden p-2"
                >
                  <button 
                    onClick={() => { navigate(`/visualizar/${report.id}`); setShowMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all"
                  >
                    <Info className="w-4 h-4" /> Detalhes
                  </button>
                  <button 
                    onClick={handleShare}
                    className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all"
                  >
                    <Share2 className="w-4 h-4" /> Compartilhar
                  </button>
                  
                  {isAdmin && (
                    <>
                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-2 mx-4" />
                      <button 
                        onClick={() => { navigate('/admin'); setShowMenu(false); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all"
                      >
                        <Edit2 className="w-4 h-4" /> Editar
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 mt-auto pt-6 border-t border-slate-100 dark:border-slate-800/50">
          <div className="flex -space-x-2">
            {report.tags.slice(0, 3).map((tag, i) => (
              <div 
                key={tag}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[9px] font-black rounded-full uppercase tracking-widest border border-white dark:border-slate-900 shadow-sm"
                style={{ zIndex: 3 - i }}
              >
                {tag}
              </div>
            ))}
          </div>
          {report.accessCount !== undefined && (
            <div className="ml-auto flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-black uppercase tracking-tighter">
              <TrendingUp className="w-3 h-3" /> {report.accessCount}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});
