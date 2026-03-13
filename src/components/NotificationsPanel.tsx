import { useEffect } from 'react';
import { useAuthStore, useNotificationStore, type NotificationData } from '@/store';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Bell, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Wallet, 
  X,
  Trash2,
  CheckCheck,
  ClipboardList
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

interface NotificationsPanelProps {
  onClose: () => void;
}

export const NotificationsPanel = ({ onClose }: NotificationsPanelProps) => {
  const { user } = useAuthStore();
  const { 
    notifications,
    fetchNotifications,
    markAsRead, 
    markAllAsRead, 
    deleteNotification,
    getUnreadCount 
  } = useNotificationStore();
  
  // Fetch notifications on mount
  useEffect(() => {
    if (user) {
      fetchNotifications(user.id);
    }
  }, [user, fetchNotifications]);
  
  const userNotifications = user ? notifications.filter(n => n.userId === user.id) : [];
  const unreadCount = user ? getUnreadCount(user.id) : 0;

  const getIcon = (type: string) => {
    switch (type) {
      case 'attendance_reminder':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'leave_approval':
        return <Calendar className="w-4 h-4 text-emerald-600" />;
      case 'reimbursement_approval':
        return <Wallet className="w-4 h-4 text-amber-600" />;
      case 'task_assigned':
        return <ClipboardList className="w-4 h-4 text-purple-600" />;
      default:
        return <Bell className="w-4 h-4 text-gray-600" />;
    }
  };

  const getBgColor = (type: string) => {
    switch (type) {
      case 'attendance_reminder':
        return 'bg-blue-100';
      case 'leave_approval':
        return 'bg-emerald-100';
      case 'reimbursement_approval':
        return 'bg-amber-100';
      case 'task_assigned':
        return 'bg-purple-100';
      default:
        return 'bg-gray-100';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Panel */}
      <div className="relative w-full max-w-md bg-white shadow-2xl h-full animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="w-5 h-5 text-gray-700" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Notifikasi</h3>
              <p className="text-xs text-gray-500">
                {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => user && markAllAsRead(user.id)}
                className="text-xs"
              >
                <CheckCheck className="w-4 h-4 mr-1" />
                Baca Semua
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <ScrollArea className="h-[calc(100vh-80px)]">
          {userNotifications.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {userNotifications.map((notification: NotificationData) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 transition-colors ${
                    !notification.read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="flex gap-3">
                    <div className={`w-10 h-10 ${getBgColor(notification.type)} rounded-full flex items-center justify-center flex-shrink-0`}>
                      {getIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-gray-900 text-sm">
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-600 mt-0.5">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDistanceToNow(new Date(notification.createdAt), { 
                              addSuffix: true,
                              locale: id 
                            })}
                          </p>
                        </div>
                        {!notification.read && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                        )}
                      </div>
                      <div className="flex gap-2 mt-2">
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                            className="h-7 text-xs"
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Tandai dibaca
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteNotification(notification.id)}
                          className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3 mr-1" />
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <Bell className="w-12 h-12 mb-3 opacity-30" />
              <p>Belum ada notifikasi</p>
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
};

export default NotificationsPanel;
