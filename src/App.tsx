import { useEffect, useState } from 'react';
import { useAuthStore, requestNotificationPermission } from '@/store';
import { useReminder } from '@/hooks/useReminder';
import { Login } from '@/components/Login';
import { Dashboard } from '@/components/Dashboard';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

function App() {
  const { isAuthenticated, user } = useAuthStore();
  const [isReady, setIsReady] = useState(false);
  
  // Initialize reminder system
  useReminder();

  useEffect(() => {
    // Request notification permission on mount
    if ('Notification' in window && Notification.permission === 'default') {
      requestNotificationPermission();
    }
    
    setIsReady(true);
  }, []);

  useEffect(() => {
    if (user && isAuthenticated) {
      toast.success(`Selamat datang, ${user.name.split(' ')[0]}!`, {
        description: 'Anda berhasil masuk ke sistem absensi ESYR.',
      });
    }
  }, [user, isAuthenticated]);

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-emerald-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-bold text-2xl">E</span>
          </div>
          <p className="text-gray-500">Memuat aplikasi...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {isAuthenticated ? (
        <Dashboard onLogout={() => {}} />
      ) : (
        <Login onLogin={() => {}} />
      )}
      <Toaster position="top-right" richColors />
    </>
  );
}

export default App;
