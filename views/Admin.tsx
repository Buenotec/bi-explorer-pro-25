
import React, { useState } from 'react';
import { 
  Plus, 
  Settings, 
  ShieldAlert, 
  CheckCircle2, 
  Power,
  Layers,
  Database,
  Palette,
  Layout as LayoutIcon,
  Image as ImageIcon,
  Save,
  Trash2,
  ExternalLink,
  X,
  Edit2,
  Users,
  UserPlus,
  ShieldCheck,
  Mail,
  UserCog,
  Monitor,
  LogOut,
  Loader2,
  Hammer,
  Info,
  Search,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI } from "@google/genai";
import { ReportType, TenantConfig, Report, User, UserRole } from '../types';
import { useApp } from '../App';

export const Admin: React.FC = () => {
  const { config, setConfig, reports, setReports, users, setUsers, currentUser, isSyncing, firebaseUser, syncData } = useApp();
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'whitelabel' | 'capacity' | 'firebase'>('reports');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [capacityActive, setCapacityActive] = useState(true);
  const [editingReport, setEditingReport] = useState<Partial<Report> | null>(null);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [isWebSearching, setIsWebSearching] = useState(false);
  const [webSearchResults, setWebSearchResults] = useState<string[]>([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [newUser, setNewUser] = useState<Partial<User>>({
    name: '',
    email: '',
    role: UserRole.VIEWER,
    avatarUrl: ''
  });

  // Password Protection
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = config.adminPassword || '112233';
    if (password === correctPassword) {
      setIsAuthenticated(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPassword('');
    }
  };

  // Estados locais para o form de White Label
  const [formConfig, setFormConfig] = useState<TenantConfig>(config);

  React.useEffect(() => {
    setFormConfig(config);
  }, [config]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-sky-100 dark:bg-sky-900/30 rounded-2xl flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8 text-sky-600" />
          </div>
          <h2 className="text-2xl font-bold dark:text-white">Área Restrita</h2>
          <p className="text-slate-500 text-sm mt-2">Insira a senha de administrador para acessar as configurações.</p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha de acesso"
              className={`w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-2 outline-none transition-all dark:text-white ${
                passwordError ? 'border-rose-500 focus:ring-rose-500' : 'border-transparent focus:border-sky-500'
              }`}
              autoFocus
            />
            {passwordError && (
              <p className="text-rose-500 text-xs font-bold mt-2 ml-1">Senha incorreta. Tente novamente.</p>
            )}
          </div>
          <button 
            type="submit"
            className="w-full py-3 bg-sky-600 text-white font-bold rounded-xl shadow-lg hover:bg-sky-500 transition-all active:scale-95"
            style={{ backgroundColor: config.primaryColor }}
          >
            Acessar Painel
          </button>
        </form>
      </div>
    );
  }

  const handleSaveWhiteLabel = async () => {
    const success = await setConfig(formConfig);
    if (success) {
      alert('Configurações de marca salvas com sucesso!');
    } else {
      alert('Erro ao salvar. Verifique se você está logado com o Google e se o domínio está autorizado.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check original file size - if it's massive (e.g. > 10MB), we should still warn
      if (file.size > 10 * 1024 * 1024) {
        alert('O arquivo original é muito grande (>10MB). Por favor, escolha uma imagem menor.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimensions for thumbnails - keeping it reasonable for Firestore
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 768;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Try to compress with different qualities to fit under 800KB (leaving room for other doc data)
          let quality = 0.8;
          let compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          
          // If still too large, reduce quality further
          while (compressedBase64.length > 800 * 1024 && quality > 0.1) {
            quality -= 0.1;
            compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          }

          if (compressedBase64.length > 1024 * 1024) {
            alert('Mesmo após a compressão, a imagem excedeu o limite do banco de dados. Por favor, use uma imagem com menos detalhes ou menor resolução.');
            return;
          }

          callback(compressedBase64);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveReport = async (id: string) => {
    if(confirm('Tem certeza que deseja remover este relatório?')) {
      const success = await setReports(reports.filter(r => r.id !== id));
      if (!success) alert('Erro ao remover relatório. Verifique seu login.');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const userToSave = editingUser || newUser;
    
    if (!userToSave.name || !userToSave.email) {
      alert('Nome e E-mail são obrigatórios.');
      return;
    }

    // Use a seeded avatar if none provided to avoid random changes
    const avatarUrl = userToSave.avatarUrl || `https://i.pravatar.cc/150?u=${encodeURIComponent(userToSave.email)}`;

    let updatedUsers: User[];
    
    if (editingUser && editingUser.id) {
      updatedUsers = users.map(u => u.id === editingUser.id ? { ...u, ...editingUser, avatarUrl } as User : u);
    } else {
      const userToAdd = {
        ...userToSave,
        id: `u-${Math.random().toString(36).substr(2, 9)}`,
        tenantId: 't1',
        avatarUrl
      } as User;
      updatedUsers = [...users, userToAdd];
    }

    const success = await setUsers(updatedUsers);
    if (success) {
      setIsUserModalOpen(false);
      setEditingUser(null);
      setNewUser({ name: '', email: '', role: UserRole.VIEWER, avatarUrl: '' });
      alert(editingUser ? 'Usuário atualizado com sucesso.' : `Usuário ${userToSave.name} adicionado com sucesso.`);
    } else {
      alert('Erro ao salvar usuário. Verifique se você está logado com o Google e se o Firebase está configurado.');
    }
  };

  const handleRemoveUser = async (id: string) => {
    if (id === currentUser.id) {
      alert("Você não pode remover a si mesmo.");
      return;
    }
    if(confirm('Remover este usuário impedirá seu acesso aos BI´s. Confirmar?')) {
      const success = await setUsers(users.filter(u => u.id !== id));
      if (!success) alert('Erro ao remover usuário. Verifique seu login.');
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    
    setIsSavingReport(true);
    let success = false;
    try {
      if (editingReport.id) {
        success = await setReports(reports.map(r => r.id === editingReport.id ? { ...r, ...editingReport } as Report : r)) as any;
      } else {
        const newReport = { 
          ...editingReport, 
          id: `rep-${crypto.randomUUID()}`, 
          tenantId: 't1', 
          isFavorite: false, 
          tags: editingReport.tags || [], 
          riskLevel: editingReport.riskLevel || 'BAIXO',
          accessCount: 0
        } as Report;
        success = await setReports([...reports, newReport]) as any;
      }

      if (success) {
        setIsModalOpen(false);
        setEditingReport(null);
      } else {
        alert('Erro ao salvar relatório. Verifique se você está logado com o Google.');
      }
    } catch (error) {
      console.error("Error saving report:", error);
      alert('Ocorreu um erro ao salvar o relatório.');
    } finally {
      setIsSavingReport(false);
    }
  };

  // Fix: Added missing handleToggleCapacity function
  const handleToggleCapacity = () => {
    setCapacityActive(!capacityActive);
  };

  const handleWebSearch = async () => {
    if (!webSearchQuery.trim()) return;
    setIsWebSearching(true);
    setWebSearchResults([]); // Clear previous results
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Encontre 9 URLs diretas de imagens de alta qualidade (preferencialmente Unsplash ou Pexels) relacionadas a "${webSearchQuery}". Retorne apenas um array JSON de strings com as URLs.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
        }
      });
      
      const results = JSON.parse(response.text);
      if (Array.isArray(results)) {
        // Ensure it's a flat array of strings
        const flatResults = results.map(item => Array.isArray(item) ? item[0] : item).filter(item => typeof item === 'string');
        setWebSearchResults(flatResults);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Web search error:", error);
      // Fallback to loremflickr if Gemini fails
      const keywords = webSearchQuery.split(' ').join(',');
      const fallbackResults = Array.from({ length: 9 }).map((_, i) => 
        `https://loremflickr.com/800/600/${keywords}?lock=${Math.floor(Math.random() * 100000) + i}`
      );
      setWebSearchResults(fallbackResults);
    } finally {
      setIsWebSearching(false);
    }
  };

  const handleGenerateImage = async (target: 'report' | 'logo' | 'favicon') => {
    if (!webSearchQuery.trim()) return;
    setIsGeneratingImage(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = target === 'report' 
        ? `Uma capa profissional para um relatório de dashboard sobre: ${webSearchQuery}. Estilo moderno, corporativo, alta resolução.`
        : target === 'logo'
        ? `Um logo minimalista e moderno para uma empresa chamada: ${webSearchQuery}. Fundo transparente ou sólido, design vetorial.`
        : `Um ícone de favicon minimalista para: ${webSearchQuery}. Design simples e legível em tamanhos pequenos.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
      });
      
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          const imageUrl = `data:image/png;base64,${base64EncodeString}`;
          
          if (target === 'report') {
            setEditingReport(prev => prev ? { ...prev, thumbnailUrl: imageUrl } : null);
          } else if (target === 'logo') {
            setFormConfig(prev => ({ ...prev, logoUrl: imageUrl }));
          } else {
            setFormConfig(prev => ({ ...prev, faviconUrl: imageUrl }));
          }
          break;
        }
      }
    } catch (error) {
      console.error("Image generation error:", error);
      alert("Erro ao gerar imagem com IA. Tente novamente.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-6xl mx-auto space-y-8 pb-20"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsAuthenticated(false)}
            className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-rose-500 transition-colors"
            title="Sair do Painel"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Settings className="w-6 h-6" style={{ color: config.primaryColor }} /> Painel de Administração
            </h1>
            <p className="text-slate-500 text-sm mt-1">Gestão de infraestrutura, marca e governança de acessos.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={syncData}
            disabled={isSyncing}
            className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold dark:text-white hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50 shadow-sm"
          >
            <Database className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
          </button>
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl overflow-x-auto max-w-full gap-1">
          {[
            { id: 'reports', label: 'Relatórios', icon: Database },
            { id: 'users', label: 'Usuários', icon: Users },
            { id: 'whitelabel', label: 'Marca', icon: Palette },
            { id: 'capacity', label: 'Capacidade', icon: Power },
            { id: 'firebase', label: 'Firebase', icon: ShieldCheck },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap relative group ${
                activeTab === tab.id 
                  ? 'text-white' 
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-xl shadow-lg shadow-indigo-500/20"
                  style={{ backgroundColor: config.primaryColor }}
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <tab.icon className={`w-4 h-4 relative z-10 transition-transform ${activeTab === tab.id ? 'scale-110' : 'group-hover:scale-110'}`} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>

    <AnimatePresence mode="wait">
        {activeTab === 'users' && (
          <motion.div 
            key="users"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
               <h2 className="text-xl font-bold dark:text-white">Usuários com Acesso</h2>
               <button 
                 onClick={() => setIsUserModalOpen(true)}
                 className="flex items-center gap-2 px-6 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-transform active:scale-95"
                 style={{ backgroundColor: config.primaryColor }}
               >
                 <UserPlus className="w-4 h-4" /> Adicionar Usuário
               </button>
            </div>

            <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden shadow-sm">
               <table className="w-full text-left">
                 <thead>
                   <tr className="bg-slate-50/50 dark:bg-slate-800/30">
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Usuário</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">E-mail</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Cargo</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status BI</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Ações</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/50">
                   {users.map(u => (
                     <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img src={u.avatarUrl} className="w-8 h-8 rounded-full object-cover" alt="" />
                            <span className="text-sm font-bold dark:text-white">{u.name} {u.id === currentUser.id && <span className="text-[10px] bg-sky-100 text-sky-600 px-1.5 rounded ml-1 font-bold uppercase">Admin Master</span>}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{u.email}</td>
                        <td className="px-6 py-4">
                           <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                             u.role === UserRole.ADMIN ? 'bg-indigo-100 text-indigo-700' :
                             u.role === UserRole.EDITOR ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                           }`}>
                             {u.role}
                           </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                             <span className="text-xs text-emerald-600 font-bold italic">Online</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button 
                              onClick={() => {
                                setEditingUser(u);
                                setIsUserModalOpen(true);
                              }}
                              className="p-2 text-slate-400 hover:text-sky-500 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleRemoveUser(u.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'reports' && (
          <motion.div 
            key="reports"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
               <h2 className="text-xl font-bold dark:text-white">Repositório de Relatórios</h2>
               <button 
                 onClick={() => {
                   setEditingReport({
                     id: crypto.randomUUID(),
                     name: '',
                     description: '',
                     thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
                     type: ReportType.EMBEDDED,
                     category: 'Vendas',
                     riskLevel: 'MÉDIO',
                     tags: [],
                     isFavorite: false,
                     isUnderDevelopment: false,
                     isTesting: false,
                     accessCount: 0
                   });
                   setIsModalOpen(true);
                 }}
                 className="flex items-center gap-2 px-6 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-transform active:scale-95"
                 style={{ backgroundColor: config.primaryColor }}
               >
                 <Plus className="w-4 h-4" /> Novo Relatório
               </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               <motion.button 
                 whileHover={{ scale: 1.02 }}
                 whileTap={{ scale: 0.98 }}
                 onClick={() => {
                   setEditingReport({
                     id: crypto.randomUUID(),
                     name: '',
                     description: '',
                     thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
                     type: ReportType.EMBEDDED,
                     category: 'Vendas',
                     riskLevel: 'MÉDIO',
                     tags: [],
                     isFavorite: false,
                     isUnderDevelopment: false,
                     isTesting: false,
                     accessCount: 0
                   });
                   setIsModalOpen(true);
                 }}
                 className="h-48 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all group bg-white/40 dark:bg-slate-900/20 backdrop-blur-sm"
                 style={{ borderColor: config.primaryColor + '40' }}
               >
                 <div className="w-12 h-12 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: config.primaryColor + '20' }}>
                   <Plus className="w-6 h-6" style={{ color: config.primaryColor }} />
                 </div>
                 <span className="font-bold text-sm" style={{ color: config.primaryColor }}>Cadastrar Novo Relatório</span>
               </motion.button>

               {reports.map((report) => (
                 <motion.div 
                   layout
                   key={report.id} 
                   className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-[2rem] border border-slate-200/50 dark:border-slate-800/50 shadow-sm relative group"
                 >
                   <div className="flex justify-between items-start mb-4">
                     <div className="w-10 h-10 bg-sky-50 dark:bg-sky-900/30 rounded-lg flex items-center justify-center">
                       <Database className="w-5 h-5 text-sky-600" />
                     </div>
                     <span className={`px-2 py-1 text-[10px] font-bold rounded ${report.type === ReportType.EMBEDDED ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                       {report.type}
                     </span>
                   </div>
                   <h4 className="font-bold dark:text-white truncate">{report.name}</h4>
                   <p className="text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">{report.category}</p>
                   <div className="mt-6 flex justify-between gap-3">
                     <button onClick={() => { setEditingReport(report); setIsModalOpen(true); }} className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors dark:text-white">Editar</button>
                     <button onClick={() => handleRemoveReport(report.id)} className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors"><Trash2 className="w-4 h-4" /></button>
                   </div>
                 </motion.div>
               ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'whitelabel' && (
          <motion.div 
            key="whitelabel"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-8 rounded-[3rem] border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
                 <h3 className="text-lg font-bold mb-6 flex items-center gap-2 dark:text-white">
                   <Palette className="w-5 h-5 text-indigo-500" /> Identidade Visual & White Label
                 </h3>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                       <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Nome da Plataforma</label>
                       <input 
                         type="text" 
                         value={formConfig.companyName}
                         onChange={e => setFormConfig({...formConfig, companyName: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                     </div>
                     <div>
                       <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Subtítulo (Ex: Viação UNI)</label>
                       <input 
                         type="text" 
                         value={formConfig.subtitle || ''}
                         onChange={e => setFormConfig({...formConfig, subtitle: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                         placeholder="Ex: Viação UNI"
                       />
                     </div>
                   </div>

                   <div className="space-y-4">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Logo da Plataforma</label>
                     <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={formConfig.logoUrl}
                         onChange={e => setFormConfig({...formConfig, logoUrl: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                       <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors" title="Upload">
                         <ImageIcon className="w-5 h-5 text-slate-500" />
                         <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, logoUrl: b}))} />
                       </label>
                     </div>
                     <button 
                       onClick={() => { setWebSearchQuery(formConfig.companyName); handleGenerateImage('logo'); }}
                       disabled={isGeneratingImage || !formConfig.companyName}
                       className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2 dark:text-white disabled:opacity-50 border border-slate-200 dark:border-slate-700"
                     >
                       {isGeneratingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-indigo-500" />}
                       Gerar Logo com IA
                     </button>
                   </div>

                   <div className="space-y-4">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Favicon (Ícone do Navegador)</label>
                     <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={formConfig.faviconUrl}
                         onChange={e => setFormConfig({...formConfig, faviconUrl: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                       <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors" title="Upload">
                         <ImageIcon className="w-5 h-5 text-slate-500" />
                         <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, faviconUrl: b}))} />
                       </label>
                     </div>
                     <button 
                       onClick={() => { setWebSearchQuery(formConfig.companyName); handleGenerateImage('favicon'); }}
                       disabled={isGeneratingImage || !formConfig.companyName}
                       className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2 dark:text-white disabled:opacity-50 border border-slate-200 dark:border-slate-700"
                     >
                       {isGeneratingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-indigo-500" />}
                       Gerar Favicon com IA
                     </button>
                   </div>

                   <div>
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Primária</label>
                     <div className="flex gap-3">
                       <input 
                         type="color" 
                         value={formConfig.primaryColor}
                         onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                         className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                       />
                       <input 
                         type="text" 
                         value={formConfig.primaryColor}
                         onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                       />
                     </div>
                   </div>
                   <div>
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Secundária</label>
                     <div className="flex gap-3">
                       <input 
                         type="color" 
                         value={formConfig.secondaryColor}
                         onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                         className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                       />
                       <input 
                         type="text" 
                         value={formConfig.secondaryColor}
                         onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                       />
                     </div>
                   </div>
                   <div className="col-span-2">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Senha do Painel Admin</label>
                     <div className="flex gap-3">
                       <input 
                         type="text" 
                         value={formConfig.adminPassword || ''}
                         onChange={e => setFormConfig({...formConfig, adminPassword: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                         placeholder="Senha de acesso"
                       />
                     </div>
                   </div>
                 </div>

                 <div className="mt-8 flex justify-end">
                   <button 
                     onClick={handleSaveWhiteLabel}
                     disabled={isSyncing}
                     className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 disabled:opacity-50"
                     style={{ backgroundColor: config.primaryColor }}
                   >
                     {isSyncing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                     {isSyncing ? 'Salvando...' : 'Salvar Alterações'}
                   </button>
                 </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
                 <h3 className="text-sm font-bold mb-4 dark:text-white uppercase tracking-wider">Preview Mobile</h3>
                 <div className="aspect-[9/16] bg-white dark:bg-slate-950 rounded-[2.5rem] border-[8px] border-slate-900 overflow-hidden relative shadow-2xl">
                    <div className="h-12 flex items-center px-4 gap-2" style={{ backgroundColor: formConfig.primaryColor }}>
                       <img src={formConfig.logoUrl} className="w-6 h-6 rounded-lg bg-white p-0.5 object-contain" alt="" />
                       <span className="text-xs font-bold text-white uppercase truncate">{formConfig.companyName}</span>
                    </div>
                    <div className="p-4 space-y-4">
                      <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-2xl shadow-inner flex items-center justify-center">
                         <ImageIcon className="w-8 h-8 text-slate-300" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-full" />
                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
                        <div className="h-2 w-3/4 bg-slate-100 dark:bg-slate-800 rounded-full" />
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                         <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                         <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 bg-slate-800 rounded-full" />
                 </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'firebase' && (
          <motion.div 
            key="firebase"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-xl font-bold dark:text-white mb-4 flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-sky-500" /> Configuração do Firebase
              </h3>
              <p className="text-slate-500 text-sm mb-8">
                Para sincronização em tempo real e autenticação segura, configure seu próprio projeto Firebase.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h4 className="font-bold text-sm dark:text-white mb-4 uppercase tracking-wider">Domínios Autorizados</h4>
                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                      Se você estiver recebendo o erro <code className="bg-rose-100 text-rose-600 px-1 rounded">auth/unauthorized-domain</code> (comum após deploy no Netlify ou Vercel), 
                      adicione os seguintes domínios no Console do Firebase (Autenticação &gt; Configurações &gt; Domínios):
                    </p>
                    <div className="space-y-2">
                      {[
                        window.location.hostname,
                        "localhost",
                        "ais-dev-vl5cflhfa6bvdr5jwwe5pc-58751536509.us-east1.run.app",
                        "ais-pre-vl5cflhfa6bvdr5jwwe5pc-58751536509.us-east1.run.app"
                      ].map(domain => (
                        <div key={domain} className="flex items-center justify-between p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                          <code className="text-[10px] text-sky-500 font-mono">{domain}</code>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(domain);
                              alert('Copiado!');
                            }}
                            className="text-[10px] text-slate-400 hover:text-sky-500 font-bold"
                          >
                            COPIAR
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-sm dark:text-white mb-4 uppercase tracking-wider">Regras de Segurança (Firestore)</h4>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Para que o salvamento funcione, você deve configurar as regras no Console do Firebase (Firestore Database &gt; Regras):
                  </p>
                  <pre className="text-[9px] bg-slate-900 p-3 rounded-lg text-emerald-500 font-mono overflow-x-auto">
{`match /databases/{database}/documents {
  match /settings/global {
    allow read: if true;
    allow write: if request.auth != null;
  }
  match /users/{userId} {
    allow read, write: if request.auth != null 
      && request.auth.uid == userId;
  }
}`}
                  </pre>
                </div>

                <div className="p-6 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/30">
                  <h4 className="font-bold text-sm text-amber-700 dark:text-amber-400 mb-2 uppercase tracking-wider">Aviso de Segurança</h4>
                  <p className="text-xs text-amber-600 dark:text-amber-500 leading-relaxed">
                    O projeto atual está usando chaves de demonstração. Para produção, você DEVE configurar suas próprias variáveis de ambiente no arquivo <code className="bg-amber-100 dark:bg-amber-900/30 px-1 rounded">.env</code> ou no painel da plataforma.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-sm dark:text-white uppercase tracking-wider">Variáveis Necessárias</h4>
                <div className="space-y-3">
                  {[
                    'VITE_FIREBASE_API_KEY',
                    'VITE_FIREBASE_AUTH_DOMAIN',
                    'VITE_FIREBASE_PROJECT_ID',
                    'VITE_FIREBASE_STORAGE_BUCKET',
                    'VITE_FIREBASE_MESSAGING_SENDER_ID',
                    'VITE_FIREBASE_APP_ID'
                  ].map(v => (
                    <div key={v} className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">{v}</label>
                      <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-mono text-slate-400 truncate">
                        {import.meta.env[v] ? '✓ Configurado' : '✗ Não configurado (usando fallback)'}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-4">
                  <a 
                    href="https://console.firebase.google.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all"
                  >
                    Abrir Console do Firebase <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
        )}

      {activeTab === 'capacity' && (
        <motion.div 
          key="capacity"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Capacidade Power BI Embedded (Azure)</h3>
                <p className="text-slate-500 text-sm">Monitore o consumo da SKU A1 e custos estimados.</p>
              </div>
              <button 
                onClick={handleToggleCapacity}
                className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-bold transition-all shadow-md active:scale-95 ${
                  capacityActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Power className="w-4 h-4" /> {capacityActive ? 'Capacidade Ativa' : 'Capacidade Pausada'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
               <StatCardSmall label="SKU Atual" value="A1" color={config.primaryColor} />
               <StatCardSmall label="Uso de Memória" value="1.4 GB / 3GB" />
               <StatCardSmall label="Consumo Mensal" value="R$ 3.840,00" />
               <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sincronização</p>
                 <p className="text-sm font-bold text-emerald-500 mt-3 flex items-center gap-2">
                   <CheckCircle2 className="w-4 h-4" /> Azure SDK OK
                 </p>
               </div>
            </div>

            <div className="mt-12 p-8 bg-sky-50 dark:bg-sky-900/20 border border-dashed rounded-3xl relative overflow-hidden" style={{ borderColor: config.primaryColor + '40' }}>
               <div className="flex gap-6 relative z-10">
                 <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-xl shrink-0">
                    <ShieldAlert className="w-8 h-8" style={{ color: config.primaryColor }} />
                 </div>
                 <div>
                   <h4 className="font-bold text-lg text-slate-900 dark:text-white">Otimização de Custos Inteligente</h4>
                   <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                     Detectamos baixa atividade entre 22:00 e 06:00. <br />Ativar o <strong>Auto-Pause</strong> pode gerar uma economia de até <strong>R$ 1.200,00/mês</strong>.
                   </p>
                   <button className="mt-6 px-8 py-3 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:shadow-xl transition-all active:scale-95" style={{ backgroundColor: config.primaryColor }}>
                     Ativar Auto-Pause Agora
                   </button>
                 </div>
               </div>
               <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 -mr-10 -mt-10 rounded-full blur-3xl" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Status do Banco de Dados (Firebase)</h3>
                <p className="text-slate-500 text-sm">Infraestrutura de dados e sincronização em tempo real.</p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                Firebase Online
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Projeto Atual</p>
                 <p className="text-sm font-mono text-slate-900 dark:text-white break-all">
                   {import.meta.env.VITE_FIREBASE_PROJECT_ID || 'biexplorer-pro-demo'}
                 </p>
                 <div className="mt-4 flex gap-2">
                    <span className="px-2 py-0.5 bg-sky-100 text-sky-700 text-[10px] font-bold rounded uppercase">Spark (Grátis)</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded uppercase">Ativo</span>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Consumo Estimado (Free Tier)</p>
                 <div className="space-y-3 mt-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">ARMAZENAMENTO</span>
                        <span className="text-slate-900 dark:text-white">12%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: '12%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">LEITURAS/DIA</span>
                        <span className="text-slate-900 dark:text-white">4.2k / 50k</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '8.4%' }} />
                      </div>
                    </div>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Atalhos de Configuração</p>
                 <div className="grid grid-cols-2 gap-2">
                    <a href="https://console.firebase.google.com/project/_/database" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">FIRESTORE</a>
                    <a href="https://console.firebase.google.com/project/_/authentication" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">AUTH</a>
                    <a href="https://console.firebase.google.com/project/_/storage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">STORAGE</a>
                    <a href="https://console.firebase.google.com/project/_/usage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">USO</a>
                 </div>
               </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Modal Adicionar/Editar Usuário */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingUser ? 'Editar Usuário' : 'Adicionar Usuário'}</h2>
              <button 
                onClick={() => {
                  setIsUserModalOpen(false);
                  setEditingUser(null);
                }} 
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Nome Completo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Users className="w-4 h-4 text-slate-400" />
                  </span>
                  <input 
                    required 
                    type="text" 
                    value={editingUser ? editingUser.name : newUser.name} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, name: e.target.value}) : setNewUser({...newUser, name: e.target.value})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="Ex: Rodrigo Bueno" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">E-mail</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Mail className="w-4 h-4 text-slate-400" />
                  </span>
                  <input 
                    required 
                    type="email" 
                    value={editingUser ? editingUser.email : newUser.email} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, email: e.target.value}) : setNewUser({...newUser, email: e.target.value})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="rodrigo@exemplo.com" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Cargo / Perfil</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <UserCog className="w-4 h-4 text-slate-400" />
                  </span>
                  <select 
                    value={editingUser ? editingUser.role : newUser.role} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, role: e.target.value as UserRole}) : setNewUser({...newUser, role: e.target.value as UserRole})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white appearance-none outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any}
                  >
                    <option value={UserRole.VIEWER}>Visualizador</option>
                    <option value={UserRole.EDITOR}>Editor</option>
                    <option value={UserRole.ADMIN}>Administrador</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">URL do Avatar (Opcional)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={editingUser ? editingUser.avatarUrl : newUser.avatarUrl} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, avatarUrl: e.target.value}) : setNewUser({...newUser, avatarUrl: e.target.value})} 
                    className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="https://..." 
                  />
                  <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                    <ImageIcon className="w-5 h-5 text-slate-500" />
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*" 
                      onChange={e => handleFileUpload(e, (b) => editingUser ? setEditingUser({...editingUser, avatarUrl: b}) : setNewUser({...newUser, avatarUrl: b}))} 
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl flex gap-3 items-start border border-sky-100 dark:border-sky-800">
                 <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0" />
                 <p className="text-[10px] text-sky-700 dark:text-sky-300 leading-tight">
                   {editingUser ? 'As alterações serão aplicadas imediatamente ao perfil do usuário.' : 'O usuário receberá um convite por e-mail com as credenciais de acesso ao BI Explorer Pro.'}
                 </p>
              </div>

              <div className="flex gap-4 pt-4">
                 <button 
                  type="button" 
                  onClick={() => {
                    setIsUserModalOpen(false);
                    setEditingUser(null);
                  }} 
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                 <button type="submit" className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                   {editingUser ? 'Salvar' : 'Adicionar'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Relatórios (Restauração da funcionalidade Editar/Salvar) */}
      {isModalOpen && editingReport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingReport.id ? 'Editar Relatório' : 'Registrar Relatório'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSaveReport} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome do Relatório</label>
                  <input type="text" required value={editingReport.name} onChange={e => setEditingReport({...editingReport, name: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Descrição (Texto sobre a imagem)</label>
                  <textarea 
                    value={editingReport.description} 
                    onChange={e => setEditingReport({...editingReport, description: e.target.value})} 
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white h-20 resize-none" 
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                    placeholder="Descreva o relatório aqui..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo</label>
                  <select value={editingReport.type} onChange={e => setEditingReport({...editingReport, type: e.target.value as ReportType})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option value={ReportType.EMBEDDED}>Power BI Embedded</option>
                    <option value={ReportType.PUBLIC}>Link Público</option>
                    <option value={ReportType.EXTERNAL}>Dashboard Externo</option>
                    <option value={ReportType.APP}>Aplicação Web</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Categoria</label>
                  <select value={editingReport.category} onChange={e => setEditingReport({...editingReport, category: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option>Comercial</option>
                    <option>Financeiro</option>
                    <option> RH</option>
                    <option>Logística</option>
                    <option>Operacional</option>
                    <option>Apps</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">URL Pública ou do App</label>
                  <input type="text" value={editingReport.publicUrl} onChange={e => setEditingReport({...editingReport, publicUrl: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tags (Separadas por vírgula)</label>
                  <input 
                    type="text" 
                    value={editingReport.tags?.join(', ')} 
                    onChange={e => setEditingReport({...editingReport, tags: e.target.value.split(',').map(t => t.trim()).filter(t => t !== '')})} 
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" 
                    style={{ '--tw-ring-color': config.primaryColor } as any} 
                    placeholder="Ex: BI, PowerBI, Operacional"
                  />
                </div>
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-100 dark:border-amber-800 cursor-pointer group hover:border-amber-500 transition-all">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${editingReport.isUnderDevelopment ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/40' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                      <Hammer className={`w-5 h-5 ${editingReport.isUnderDevelopment ? 'animate-bounce' : ''}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-white">Under Work</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Aviso de manutenção.</p>
                    </div>
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={editingReport.isUnderDevelopment || false} 
                        onChange={e => setEditingReport({...editingReport, isUnderDevelopment: e.target.checked})} 
                        className="sr-only peer" 
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-amber-500"></div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl border border-sky-100 dark:border-sky-800 cursor-pointer group hover:border-sky-500 transition-all">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${editingReport.isTesting ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/40' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                      <Info className={`w-5 h-5 ${editingReport.isTesting ? 'animate-pulse' : ''}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-white">In Testing</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Aviso de validação.</p>
                    </div>
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={editingReport.isTesting || false} 
                        onChange={e => setEditingReport({...editingReport, isTesting: e.target.checked})} 
                        className="sr-only peer" 
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-sky-500"></div>
                    </div>
                  </label>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Thumbnail URL</label>
                  <div className="flex flex-col gap-3">
                    <div className="flex gap-2">
                      <input type="text" value={editingReport.thumbnailUrl} onChange={e => setEditingReport({...editingReport, thumbnailUrl: e.target.value})} className="flex-1 bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                      <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors" title="Upload do Computador">
                        <ImageIcon className="w-5 h-5 text-slate-500" />
                        <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setEditingReport({...editingReport, thumbnailUrl: b}))} />
                      </label>
                    </div>
                    
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Inteligência Artificial & Web</p>
                      <div className="flex flex-col gap-2 mb-3">
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder="Ex: dashboard financeiro, logística, vendas..." 
                            value={webSearchQuery}
                            onChange={e => setWebSearchQuery(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleWebSearch())}
                            className="flex-1 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 outline-none focus:ring-1"
                            style={{ '--tw-ring-color': config.primaryColor } as any}
                          />
                          <button 
                            type="button"
                            onClick={handleWebSearch}
                            disabled={isWebSearching || isGeneratingImage}
                            className="px-3 py-2 bg-slate-200 dark:bg-slate-700 rounded-lg text-xs font-bold hover:bg-slate-300 transition-colors disabled:opacity-50 flex items-center gap-1"
                          >
                            {isWebSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                            Buscar
                          </button>
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleGenerateImage('report')}
                          disabled={isWebSearching || isGeneratingImage || !webSearchQuery.trim()}
                          className="w-full py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-xs font-bold hover:from-indigo-600 hover:to-purple-700 transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {isGeneratingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          Gerar Capa com IA
                        </button>
                      </div>
                      
                      {(isWebSearching || isGeneratingImage) && (
                        <div className="flex flex-col items-center justify-center py-8 gap-3">
                          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                          <p className="text-xs text-slate-500 font-medium animate-pulse">
                            {isGeneratingImage ? 'A IA está criando sua imagem...' : 'Buscando as melhores imagens na web...'}
                          </p>
                        </div>
                      )}

                      <AnimatePresence>
                        {webSearchResults.length > 0 && !isWebSearching && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 custom-scrollbar"
                          >
                            {webSearchResults.map((url, i) => (
                              <motion.button 
                                key={i}
                                type="button"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                onClick={() => setEditingReport({...editingReport, thumbnailUrl: url})}
                                className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all group/img ${editingReport.thumbnailUrl === url ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-transparent hover:border-slate-300'}`}
                              >
                                <img src={url} className="w-full h-full object-cover transition-transform group-hover/img:scale-110" referrerPolicy="no-referrer" loading="lazy" />
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                                  <Plus className="w-4 h-4 text-white" />
                                </div>
                              </motion.button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                <button 
                  type="submit" 
                  disabled={isSavingReport} 
                  className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2" 
                  style={{ backgroundColor: config.primaryColor }}
                >
                  {isSavingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isSavingReport ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
};

const StatCardSmall = ({ label, value, color }: any) => (
  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
    <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1" style={color ? {color} : {}}>{value}</p>
  </div>
);
