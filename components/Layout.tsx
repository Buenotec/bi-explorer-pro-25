
import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ShieldCheck, 
  Settings, 
  Search, 
  Bell, 
  Menu, 
  X, 
  ChevronRight,
  Database,
  PieChart,
  AppWindow,
  User as UserIcon,
  LogOut,
  Camera,
  Check,
  TrendingUp,
  LogIn,
  Download,
  Eye,
  Info
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';
import { auth, googleProvider, signInWithPopup, signOut } from '../services/firebase';
import { OrbButton } from './OrbButton';
import { CustomCursor } from './CustomCursor';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { 
    config, 
    currentUser, 
    setCurrentUser, 
    firebaseUser, 
    isFirebaseConfigured, 
    notifications, 
    clearNotifications,
    isCompactMode,
    setIsCompactMode,
    syncData,
    isSyncing
  } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [showInstallTooltip, setShowInstallTooltip] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const location = useLocation();

  // Handle window resize
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setIsSidebarOpen(false);
      else if (window.innerWidth > 1024) setIsSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const iconMap: Record<string, any> = {
    ShieldCheck,
    TrendingUp,
    PieChart,
    Eye,
    Bell,
    Info
  };

  // PWA Install logic
  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI notify the user they can install the PWA
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    window.addEventListener('appinstalled', () => {
      // Log install to analytics
      console.log('INSTALL: Success');
      setIsInstallable(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setIsInstallModalOpen(true);
      return;
    }
    // Show the install prompt
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  // Estado local para edição de perfil
  const [profileForm, setProfileForm] = useState(currentUser);

  React.useEffect(() => {
    if (isProfileModalOpen) {
      setProfileForm(currentUser);
    }
  }, [isProfileModalOpen, currentUser]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { name: 'Relatórios', icon: PieChart, path: '/relatorios' },
    { name: 'Apps Web', icon: AppWindow, path: '/apps' },
    { name: 'Governança', icon: ShieldCheck, path: '/governanca', adminOnly: true },
    { name: 'Administração', icon: Settings, path: '/administracao', adminOnly: true },
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await setCurrentUser(profileForm);
    if (success) {
      setIsProfileModalOpen(false);
      alert('Perfil atualizado com sucesso!');
    } else {
      alert('Erro ao atualizar perfil. Verifique se você está logado com o Google.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (limit to 1MB for base64 safety in Firestore)
      if (file.size > 1024 * 1024) {
        alert('A imagem é muito grande. Por favor, escolha uma imagem menor que 1MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimensions for avatars
          const MAX_WIDTH = 300;
          const MAX_HEIGHT = 300;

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
          
          // Compress as JPEG
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
          setProfileForm({ ...profileForm, avatarUrl: compressedBase64 });
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNotificationClick = (title: string) => {
    alert(`Visualizando detalhes de: ${title}`);
    setIsNotificationsOpen(false);
  };

  const handleClearNotifications = () => {
    clearNotifications();
  };

  const handleLogin = async () => {
    if (!isFirebaseConfigured) {
      alert("Firebase não configurado. Verifique as variáveis de ambiente.");
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.code === 'auth/unauthorized-domain') {
        const currentDomain = window.location.hostname;
        const appUrl = "https://ais-dev-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app";
        const sharedUrl = "https://ais-pre-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app";
        
        alert(`ERRO DE DOMÍNIO NÃO AUTORIZADO:
        
O domínio "${currentDomain}" não está autorizado no seu projeto Firebase.

Para corrigir:
1. Vá ao Console do Firebase (console.firebase.google.com)
2. Selecione seu projeto
3. Vá em Autenticação > Configurações > Domínios Autorizados
4. Adicione os seguintes domínios:
   - ${currentDomain} (Domínio Atual)
   - ${new URL(appUrl).hostname}
   - ${new URL(sharedUrl).hostname}

Se você estiver usando o projeto padrão, considere configurar seu próprio projeto Firebase nas variáveis de ambiente.`);
      } else if (error.code === 'auth/popup-blocked') {
        alert("Erro: O popup de login foi bloqueado pelo navegador. Por favor, permita popups para este site.");
      } else if (error.code === 'auth/operation-not-allowed') {
        alert("Erro: O provedor Google não está ativado no seu projeto Firebase. Ative-o em Autenticação > Provedores de Login.");
      } else {
        alert(`Erro ao entrar com Google: ${error.message || 'Erro desconhecido'}`);
      }
    }
  };

  const handleLogout = async () => {
    if (!isFirebaseConfigured) return;
    try {
      await signOut(auth);
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="flex h-[100dvh] bg-slate-950 transition-colors duration-300">
      <CustomCursor />
      <aside 
        className={`${isSidebarOpen ? 'w-64 translate-x-0' : 'w-20 -translate-x-full lg:translate-x-0'} h-full bg-slate-900/40 backdrop-blur-2xl border-r border-white/10 transition-all duration-500 flex flex-col z-50 shadow-2xl fixed lg:relative`}
      >
        {/* Background glow for sidebar */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-500/5 to-transparent pointer-events-none" />
        
        <div className="p-6 flex flex-col items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-xl transition-transform hover:scale-105" style={{ backgroundColor: config.primaryColor }}>
            <img src={config.logoUrl} alt="Logo" className="w-10 h-10 object-contain" />
          </div>
          {isSidebarOpen && (
            <div className="flex flex-col items-center overflow-hidden">
              <span className="font-bold text-lg tracking-tight text-white truncate w-full text-center">
                {config.companyName}
              </span>
              {config.subtitle && (
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] -mt-1">
                  {config.subtitle}
                </span>
              )}
            </div>
          )}
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-10">
          {navItems.map((item) => {
            if (item.adminOnly && currentUser.role !== 'ADMIN') return null;
            const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
                  isActive 
                    ? 'bg-sky-900/20 shadow-sm border border-sky-800/50' 
                    : 'text-slate-400 hover:bg-slate-800/50'
                }`}
                style={isActive ? { color: config.primaryColor } : {}}
              >
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'animate-pulse' : ''}`} />
                {isSidebarOpen && <span className="font-medium">{item.name}</span>}
                {isActive && isSidebarOpen && <ChevronRight className="ml-auto w-4 h-4" />}
              </Link>
            );
          })}

          {isFirebaseConfigured && !firebaseUser && (
            <div className="pt-4 mt-4 border-t border-slate-800">
              <button 
                onClick={handleLogin}
                className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-white font-bold transition-all active:scale-95 shadow-lg"
                style={{ backgroundColor: config.primaryColor }}
              >
                <LogIn className="w-5 h-5" />
                {isSidebarOpen && <span className="font-medium">Entrar com Google</span>}
              </button>
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-slate-800">
            <button 
              onClick={handleInstallClick}
              className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-emerald-400 font-bold transition-all active:scale-95 hover:bg-emerald-400/10 border border-emerald-400/20"
            >
              <Download className="w-5 h-5" />
              {isSidebarOpen && <span className="font-medium">Instalar App</span>}
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900">
          {!isFirebaseConfigured && isSidebarOpen && (
            <div className="px-3 py-2 bg-amber-900/20 border border-amber-800 rounded-xl mb-2">
              <p className="text-[10px] text-amber-400 font-medium">Firebase não configurado</p>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-slate-400 hover:bg-slate-800 transition-all active:scale-95"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {isSidebarOpen && <span className="font-medium">Recolher</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-slate-950 mesh-gradient">
        <header 
          className="h-16 md:h-20 border-b flex items-center justify-between px-4 md:px-10 sticky top-0 z-40 shadow-2xl backdrop-blur-3xl transition-all duration-500"
          style={{ 
            backgroundColor: 'rgba(15, 23, 42, 0.6)', 
            borderBottomColor: `${config.primaryColor}20` 
          }}
        >
          <div className="flex items-center gap-4 w-auto md:w-1/3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex flex-col lg:hidden">
               <span className="text-xs font-black tracking-tighter text-white leading-none">{config.companyName}</span>
               <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Analytics</span>
            </div>
            <div className="relative w-full max-w-md hidden md:block group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-white transition-colors" />
              <input 
                type="text" 
                placeholder="Pesquisar relatórios..."
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-white placeholder:text-slate-500 focus:bg-white/10 focus:ring-2 focus:ring-white/20 outline-none transition-all"
                style={{ '--tw-ring-color': config.primaryColor } as any}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-6">
            {/* Sync Button */}
            <motion.button
              onClick={syncData}
              disabled={isSyncing}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className={`p-2 rounded-full border transition-all shadow-lg ${
                isSyncing 
                  ? 'bg-slate-800 text-slate-500 border-slate-700' 
                  : 'bg-white/5 text-sky-400 border-white/10 hover:bg-white/10'
              }`}
              title="Sincronizar com Firebase"
            >
              <Database className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
            </motion.button>

            {/* View Toggle (Standard/Optimized) */}
            <div className="flex items-center bg-white/5 rounded-full p-1 border border-white/10 scale-90 sm:scale-100">
              <button
                onClick={() => setIsCompactMode(false)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all ${
                  !isCompactMode ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Padrão
              </button>
              <button
                onClick={() => setIsCompactMode(true)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all ${
                  isCompactMode ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Otimizado
              </button>
            </div>

            <div className="relative hidden sm:block">
              <motion.button
                onClick={handleInstallClick}
                onMouseEnter={() => setShowInstallTooltip(true)}
                onMouseLeave={() => setShowInstallTooltip(false)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-2 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 hover:bg-emerald-500/20 transition-all shadow-lg shadow-emerald-500/10 group"
              >
                <Download className="w-5 h-5 group-hover:animate-bounce" />
              </motion.button>
              
              <AnimatePresence>
                {showInstallTooltip && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute top-full right-0 mt-3 px-4 py-2 bg-slate-900 text-white text-[10px] font-bold rounded-xl shadow-2xl whitespace-nowrap z-[60] border border-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      Clique para instalar a plataforma / sistema
                    </div>
                    <div className="absolute -top-1 right-4 w-2 h-2 bg-slate-900 border-t border-l border-white/10 rotate-45" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div 
              className="relative"
              onMouseEnter={() => setIsNotificationsOpen(true)}
              onMouseLeave={() => setIsNotificationsOpen(false)}
            >
              <button className="text-slate-400 hover:text-white relative transition-all active:scale-90 group p-2 rounded-full hover:bg-white/5">
                <Bell className="w-5 h-5 group-hover:animate-[wiggle_0.5s_ease-in-out_infinite]" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-slate-900 shadow-sm">
                    {notifications.length}
                  </span>
                )}
              </button>
                
              {isNotificationsOpen && (
                <div className="absolute top-full right-0 mt-2 w-72 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between mb-4">
                       <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Notificações</h4>
                       <button 
                         onClick={handleClearNotifications}
                         className="text-[10px] text-sky-500 hover:underline cursor-pointer"
                       >
                         Limpar tudo
                       </button>
                    </div>
                    <div className="space-y-3">
                      {notifications.length === 0 ? (
                        <p className="text-center py-4 text-xs text-slate-500">Nenhuma notificação</p>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif.title)}
                            className={`p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-white/10`}
                          >
                            <div className="flex gap-3">
                               <div className={`w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center shrink-0`}>
                                  {(() => {
                                    const IconComponent = iconMap[notif.icon] || Bell;
                                    return <IconComponent className={`w-4 h-4 text-sky-400`} />;
                                  })()}
                               </div>
                               <div>
                                  <p className="text-xs font-bold text-white">{notif.title}</p>
                                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{notif.desc}</p>
                               </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-white/10 hidden sm:block" />
            
            <button 
              onClick={() => {
                setProfileForm(currentUser);
                setIsProfileModalOpen(true);
              }}
              className="flex items-center gap-2 md:gap-3 group hover:bg-white/5 p-1 md:p-1.5 md:pr-4 rounded-full transition-all border border-transparent hover:border-white/10"
            >
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold text-white leading-none">{currentUser.name}</p>
                <p className="text-[9px] text-slate-400 mt-1 uppercase font-bold tracking-widest">{currentUser.role} MASTER</p>
              </div>
              <div className="relative">
                <img 
                  src={currentUser.avatarUrl} 
                  alt="User" 
                  className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 group-hover:scale-105 transition-transform object-cover shadow-md" 
                  style={{ borderColor: config.primaryColor }} 
                />
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3.5 md:h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full shadow-sm" />
              </div>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar bg-transparent">
          {children}
        </div>

        {/* Mobile Bottom Navigation Bar */}
        {isMobile && (
          <nav className="h-16 bg-slate-900/80 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around px-2 sticky bottom-0 z-50">
            {navItems.slice(0, 4).map((item) => {
              if (item.adminOnly && currentUser.role !== 'ADMIN') return null;
              const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex flex-col items-center justify-center gap-1 w-16 h-full transition-all ${
                    isActive ? 'text-white' : 'text-slate-500'
                  }`}
                  style={isActive ? { color: config.primaryColor } : {}}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''}`} />
                  <span className="text-[9px] font-bold uppercase tracking-tighter">{item.name}</span>
                  {isActive && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute bottom-0 w-8 h-1 rounded-t-full"
                      style={{ backgroundColor: config.primaryColor }}
                    />
                  )}
                </Link>
              );
            })}
            <button 
              onClick={() => setIsProfileModalOpen(true)}
              className="flex flex-col items-center justify-center gap-1 w-16 h-full text-slate-500"
            >
              <UserIcon className="w-5 h-5" />
              <span className="text-[9px] font-bold uppercase tracking-tighter">Perfil</span>
            </button>
          </nav>
        )}
      </main>

      {/* Floating Action Button for Mobile Install */}
      {isMobile && (
        <div className="fixed bottom-20 right-6 z-[100]">
          <OrbButton 
            onClick={handleInstallClick}
            icon={<Download className="w-6 h-6" />}
            color={config.primaryColor}
          />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse z-20" />
        </div>
      )}

      {/* Overlay for mobile sidebar */}
      <AnimatePresence>
        {isMobile && isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Modal de Instalação Moderno */}
      <AnimatePresence>
        {isInstallModalOpen && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInstallModalOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-slate-900 border border-white/10 w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-sky-500 via-emerald-500 to-sky-500" />
              
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <div className="w-16 h-16 bg-sky-500/10 rounded-2xl flex items-center justify-center border border-sky-500/20">
                    <Download className="w-8 h-8 text-sky-400" />
                  </div>
                  <button 
                    onClick={() => setIsInstallModalOpen(false)}
                    className="p-2 hover:bg-white/5 rounded-full text-slate-400 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <h3 className="text-2xl font-bold text-white mb-2">Instalar BI Explorer Pro</h3>
                <p className="text-slate-400 mb-8">Tenha acesso rápido e uma experiência nativa instalando nossa plataforma no seu dispositivo.</p>

                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="w-8 h-8 bg-sky-500/20 rounded-lg flex items-center justify-center shrink-0 text-sky-400 font-bold text-sm">1</div>
                    <div>
                      <p className="text-white font-bold text-sm">Desktop (Chrome/Edge)</p>
                      <p className="text-xs text-slate-500 mt-1">Clique no ícone de instalação na barra de endereços do navegador.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                    <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center shrink-0 text-emerald-400 font-bold text-sm">2</div>
                    <div>
                      <p className="text-white font-bold text-sm">Mobile (Android/iOS)</p>
                      <p className="text-xs text-slate-500 mt-1">No Android, clique em "Instalar". No iOS, use "Adicionar à Tela de Início" no menu de compartilhamento.</p>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setIsInstallModalOpen(false)}
                  className="w-full mt-8 py-4 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-2xl transition-all shadow-lg shadow-sky-500/20 active:scale-[0.98]"
                >
                  Entendi, vamos lá!
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Perfil */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold dark:text-white flex items-center gap-3">
                <UserIcon className="w-6 h-6 text-sky-500" /> Meu Perfil
              </h2>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="flex flex-col items-center gap-4 mb-6">
                <div className="relative group cursor-pointer">
                  <img src={profileForm.avatarUrl} className="w-28 h-28 rounded-full object-cover border-4 border-slate-100 dark:border-slate-800 shadow-2xl transition-transform group-hover:scale-105" alt="" />
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white w-8 h-8" />
                  </div>
                </div>
                <div className="w-full">
                   <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">URL da Foto de Perfil</label>
                   <div className="flex gap-2">
                     <input 
                       type="text"
                       value={profileForm.avatarUrl}
                       onChange={e => setProfileForm({...profileForm, avatarUrl: e.target.value})}
                       className="flex-1 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl text-xs border-none focus:ring-2 dark:text-white"
                       style={{ '--tw-ring-color': config.primaryColor } as any}
                     />
                     <label className="cursor-pointer p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                       <Camera className="w-4 h-4 text-slate-500" />
                       <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                     </label>
                   </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome Completo</label>
                  <input 
                    type="text" 
                    value={profileForm.name}
                    onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">E-mail Corporativo</label>
                  <input 
                    type="email" 
                    value={profileForm.email}
                    onChange={e => setProfileForm({...profileForm, email: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                {firebaseUser && (
                  <button 
                    type="button" 
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 px-4 py-3.5 text-rose-500 font-bold hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-colors"
                  >
                    <LogOut className="w-5 h-5" /> Sair
                  </button>
                )}
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="flex-1 py-3.5 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors">Voltar</button>
                <button type="submit" className="flex-1 py-3.5 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                  <Check className="w-5 h-5" /> Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(12deg); }
          75% { transform: rotate(-12deg); }
        }
      `}} />
    </div>
  );
};
