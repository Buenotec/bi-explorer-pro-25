
import React, { useState, useMemo, useEffect } from 'react';
import { CATEGORIES, MOCK_USER } from '../constants';
import { ReportCard } from '../components/ReportCard';
import { Filter, Search, Sparkles, TrendingUp, BarChart3, Users as UsersIcon, Activity } from 'lucide-react';
import { useApp } from '../App';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { OrbButton } from '../components/OrbButton';

export const Dashboard: React.FC = () => {
  const { reports, setReports, config, currentUser, users, logs, isCompactMode, isMobile, addNotification } = useApp();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchesCategory = selectedCategory === 'Todos' || r.category === selectedCategory;
      const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            r.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [reports, selectedCategory, searchQuery]);

  const handleToggleFavorite = (id: string) => {
    setReports(reports.map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r));
  };

  const firstName = useMemo(() => {
    if (!currentUser.name) return 'Usuário';
    return currentUser.name.split(' ')[0];
  }, [currentUser.name]);

  return (
    <div className={`space-y-6 md:space-y-10 ${isMobile ? 'pb-24' : 'pb-10'}`}>
      {/* Hero Section with Glassmorphism and better typography */}
      <section className={`relative overflow-hidden rounded-[2.5rem] ${isCompactMode ? 'p-6' : 'p-8 md:p-16'} text-white shadow-2xl transition-all duration-700 group`} style={{ backgroundColor: config.primaryColor }}>
        {/* Animated background elements */}
        <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-1000" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-black/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-1000" />
        </div>

        <div className="relative z-10 max-w-3xl">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-4 md:mb-6"
          >
             <div className="px-4 py-1.5 bg-white/10 backdrop-blur-xl rounded-full text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 border border-white/20">
               <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
               Sistemas de BI & Analytics
             </div>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className={`${isCompactMode ? 'text-3xl' : 'text-4xl md:text-6xl'} font-black mb-4 md:mb-6 leading-[1.1] tracking-tight`}
          >
            Olá, <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-white/80 to-white/60">{firstName}</span>!
          </motion.h1>
          
          {!isCompactMode && (
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-white/80 text-lg md:text-xl mb-10 max-w-xl leading-relaxed font-medium"
            >
              Sua central de inteligência está atualizada. Acompanhe os indicadores e tome decisões baseadas em dados reais.
            </motion.p>
          )}
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap items-center gap-3 md:gap-4"
          >
            <button 
              onClick={() => navigate('/relatorios')}
              className={`${isCompactMode ? 'px-6 py-3 text-sm' : 'px-8 py-4'} bg-white text-slate-900 font-black rounded-2xl hover:shadow-2xl hover:scale-105 transition-all flex items-center gap-3 active:scale-95 group/btn`} 
              style={{ color: config.primaryColor }}
            >
              Relatórios
              <BarChart3 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </button>
            
            {!isCompactMode && (
              <button 
                onClick={() => navigate('/apps')}
                className="px-8 py-4 bg-black/20 backdrop-blur-md text-white border border-white/20 font-bold rounded-2xl hover:bg-black/30 transition-all active:scale-95"
              >
                Ver Apps Web
              </button>
            )}

            <div className="ml-auto hidden md:block">
              <OrbButton 
                onClick={() => addNotification({ title: 'AI Insights', desc: 'Analisando dados com Gemini AI...', icon: 'Sparkles', color: 'purple' })}
                icon={<Sparkles className="w-8 h-8" />}
                color="#a855f7"
              />
            </div>
          </motion.div>
        </div>
        
        <div className="absolute bottom-0 right-0 p-8 opacity-10 pointer-events-none hidden lg:block">
          <TrendingUp className="w-64 h-64 text-white" strokeWidth={0.5} />
        </div>
      </section>

      {/* Stats Grid with modern cards */}
      <div className={`grid grid-cols-1 ${isCompactMode ? 'grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-4 md:gap-6`}>
        <StatCard 
          icon={BarChart3} 
          label="Total" 
          value={reports.length} 
          delay={0.1}
          color="indigo"
          compact={isCompactMode}
        />
        <StatCard 
          icon={Activity} 
          label="Ativos" 
          value={reports.filter(r => (r.accessCount || 0) > 0).length} 
          delay={0.2}
          color="emerald"
          compact={isCompactMode}
        />
        {!isCompactMode && (
          <StatCard 
            icon={UsersIcon} 
            label="Acessos" 
            value={logs.filter(l => l.type === 'LOGIN').length} 
            delay={0.3}
            color="sky"
          />
        )}
      </div>

      <div className="space-y-10">
        <div className="flex flex-col md:flex-row gap-8 items-center justify-between">
          <div className="flex items-center gap-3 overflow-x-auto pb-4 w-full md:w-auto no-scrollbar">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-6 py-3 rounded-2xl text-sm font-black whitespace-nowrap transition-all duration-500 backdrop-blur-md border ${
                  selectedCategory === cat 
                    ? 'text-white shadow-2xl shadow-indigo-500/20 border-transparent scale-105' 
                    : 'bg-white/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 border-slate-200/50 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
                style={selectedCategory === cat ? { backgroundColor: config.primaryColor } : {}}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-96 group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 group-focus-within:text-indigo-500 transition-all duration-300" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome ou descrição..."
              className="w-full pl-14 pr-6 py-4 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/50 dark:border-slate-800/50 rounded-3xl text-sm focus:ring-4 outline-none shadow-xl shadow-slate-200/20 dark:shadow-none transition-all dark:text-white font-medium"
              style={{ '--tw-ring-color': `${config.primaryColor}20` } as any}
            />
          </div>
        </div>

        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10"
        >
          {filteredReports.map((report, idx) => (
            <motion.div
              key={report.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
            >
              <ReportCard 
                report={report} 
                onToggleFavorite={handleToggleFavorite} 
              />
            </motion.div>
          ))}
        </motion.div>

        {filteredReports.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-40 text-center bg-white/20 dark:bg-slate-900/20 backdrop-blur-md rounded-[4rem] border-4 border-dashed border-slate-200/50 dark:border-slate-800/50"
          >
            <div className="w-24 h-24 bg-white dark:bg-slate-800 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl rotate-12">
               <Filter className="text-slate-300 w-12 h-12" />
            </div>
            <h3 className="text-3xl font-black text-slate-800 dark:text-white">Nenhum resultado</h3>
            <p className="text-slate-500 mt-4 max-w-sm mx-auto font-medium">Não encontramos relatórios com esses critérios. Tente mudar os filtros ou a busca.</p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, delay, color, compact }: any) => {
  const colors: any = {
    indigo: 'bg-indigo-500/10 text-indigo-500',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    sky: 'bg-sky-500/10 text-sky-400'
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -5 }}
      className={`bg-white/5 backdrop-blur-xl ${compact ? 'p-4 rounded-3xl' : 'p-8 rounded-[2.5rem]'} border border-white/10 shadow-2xl flex items-center ${compact ? 'gap-3' : 'gap-6'} group transition-all`}
    >
      <div className={`${compact ? 'w-10 h-10 rounded-xl' : 'w-16 h-16 rounded-2xl'} flex items-center justify-center transition-transform group-hover:scale-110 duration-500 ${colors[color]}`}>
        <Icon className={compact ? 'w-5 h-5' : 'w-8 h-8'} />
      </div>
      <div>
        <p className={`${compact ? 'text-[8px]' : 'text-[10px]'} font-black text-slate-500 uppercase tracking-[0.2em] mb-1`}>{label}</p>
        <p className={`${compact ? 'text-xl' : 'text-4xl'} font-black text-white tabular-nums`}>{value}</p>
      </div>
    </motion.div>
  );
};
