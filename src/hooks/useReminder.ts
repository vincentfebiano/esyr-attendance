import { useEffect, useRef } from 'react';
import { useNotificationStore, useAuthStore } from '@/store';

export const useReminder = () => {
  const { user } = useAuthStore();
  const { 
    reminderSettings, 
    addNotification 
  } = useNotificationStore();
  
  const checkInSentRef = useRef<string | null>(null);
  const checkOutSentRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const checkReminders = () => {
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:mm format
      const today = now.toISOString().split('T')[0];

      // Check-in reminder
      if (reminderSettings.checkInReminder) {
        if (currentTime === reminderSettings.checkInTime && checkInSentRef.current !== today) {
          addNotification({
            userId: user.id,
            type: 'attendance_reminder',
            title: 'Pengingat Check-in',
            message: 'Jangan lupa check-in untuk hari ini!',
          });
          checkInSentRef.current = today;
        }
      }

      // Check-out reminder
      if (reminderSettings.checkOutReminder) {
        if (currentTime === reminderSettings.checkOutTime && checkOutSentRef.current !== today) {
          addNotification({
            userId: user.id,
            type: 'attendance_reminder',
            title: 'Pengingat Check-out',
            message: 'Jangan lupa check-out sebelum pulang!',
          });
          checkOutSentRef.current = today;
        }
      }
    };

    // Check every minute
    const interval = setInterval(checkReminders, 60000);
    
    // Initial check
    checkReminders();

    return () => clearInterval(interval);
  }, [user, reminderSettings, addNotification]);

  // Reset refs at midnight
  useEffect(() => {
    const resetRefs = () => {
      checkInSentRef.current = null;
      checkOutSentRef.current = null;
    };

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    
    const timeout = setTimeout(() => {
      resetRefs();
      // Set up daily reset
      setInterval(resetRefs, 24 * 60 * 60 * 1000);
    }, msUntilMidnight);

    return () => clearTimeout(timeout);
  }, []);
};

export default useReminder;
