import { useState, useEffect } from 'react';
import { useAuthStore, useAttendanceStore, type AttendanceRecord } from '@/store';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Clock, 
  MapPin, 
  CheckCircle2, 
  LogOut, 
  Loader2, 
  Calendar,
  Navigation
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const AttendanceTab = () => {
  const { user } = useAuthStore();
  const { 
    checkIn, 
    checkOut, 
    getTodayRecord, 
    getUserRecords,
    officeLocation,
    workSchedule,
  } = useAttendanceStore();
  const { location, getCurrentPosition, clearError } = useGeolocation();
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [userRecords, setUserRecords] = useState<AttendanceRecord[]>([]);
  
  // Fetch user records on mount
  useEffect(() => {
    const fetchRecords = async () => {
      if (user) {
        const records = await getUserRecords(user.id);
        setUserRecords(records.slice(0, 10));
      }
    };
    fetchRecords();
  }, [user, getUserRecords]);
  
  const todayRecord = user ? getTodayRecord(user.id) : undefined;
  const recentRecords = userRecords;
  const canCheckIn = !todayRecord?.checkIn;
  const canCheckOut = todayRecord?.checkIn && !todayRecord?.checkOut;

  const handleCheckIn = async () => {
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    clearError();
    
    const position = await getCurrentPosition();
    
    if (position) {
      const result = await checkIn(user.id, position.latitude, position.longitude, position.address);
      setMessage({ 
        type: result.success ? 'success' : 'error', 
        text: result.message 
      });
      // Refresh records after check-in
      if (result.success) {
        const records = await getUserRecords(user.id);
        setUserRecords(records.slice(0, 10));
      }
    } else {
      setMessage({ 
        type: 'error', 
        text: location.error || 'Gagal mendapatkan lokasi' 
      });
    }
    
    setLoading(false);
  };

  const handleCheckOut = async () => {
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    clearError();
    
    const position = await getCurrentPosition();
    
    if (position) {
      const result = await checkOut(user.id, position.latitude, position.longitude, position.address);
      setMessage({ 
        type: result.success ? 'success' : 'error', 
        text: result.message 
      });
      // Refresh records after check-out
      if (result.success) {
        const records = await getUserRecords(user.id);
        setUserRecords(records.slice(0, 10));
      }
    } else {
      setMessage({ 
        type: 'error', 
        text: location.error || 'Gagal mendapatkan lokasi' 
      });
    }
    
    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-emerald-100 text-emerald-700';
      case 'late': return 'bg-amber-100 text-amber-700';
      case 'absent': return 'bg-red-100 text-red-700';
      case 'on_leave': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'present': return 'Hadir';
      case 'late': return 'Terlambat';
      case 'absent': return 'Tidak Hadir';
      case 'on_leave': return 'Cuti';
      default: return '-';
    }
  };

  return (
    <div className="space-y-4">
      {/* Message Alert */}
      {message && (
        <Alert className={message.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}>
          <AlertDescription className={message.type === 'success' ? 'text-emerald-700' : 'text-red-700'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Main Attendance Card */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Left: Current Status */}
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Status Absensi Hari Ini</p>
                <Badge className={`${getStatusColor(todayRecord?.status || 'not_set')} text-sm px-3 py-1`}>
                  {getStatusLabel(todayRecord?.status || 'not_set')}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs">Check-in</span>
                  </div>
                  <p className="text-xl font-semibold text-gray-900">
                    {todayRecord?.checkIn?.time || '--:--'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-500 mb-1">
                    <LogOut className="w-4 h-4" />
                    <span className="text-xs">Check-out</span>
                  </div>
                  <p className="text-xl font-semibold text-gray-900">
                    {todayRecord?.checkOut?.time || '--:--'}
                  </p>
                </div>
              </div>

              {todayRecord?.workHours ? (
                <div className="bg-teal-50 rounded-lg p-4">
                  <p className="text-sm text-teal-600 mb-1">Total Jam Kerja</p>
                  <p className="text-2xl font-bold text-teal-700">{todayRecord.workHours} jam</p>
                </div>
              ) : null}

              {/* Work Schedule Info */}
              <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                <p className="font-medium mb-1">Jadwal Kerja:</p>
                <p>Masuk: {workSchedule.checkInTime} | Pulang: {workSchedule.checkOutTime}</p>
                <p>Toleransi keterlambatan: {workSchedule.toleranceMinutes} menit</p>
              </div>
            </div>

            {/* Right: Action Buttons */}
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">Lokasi Kantor</p>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{officeLocation.address}</p>
                    <p className="text-xs text-gray-400 mt-1">Radius: {officeLocation.radius}m</p>
                  </div>
                </div>
              </div>

              {/* Current Location */}
              {location.latitude && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Navigation className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Lokasi Anda</p>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{location.address}</p>
                      {location.accuracy && (
                        <p className="text-xs text-gray-400 mt-1">
                          Akurasi: ±{Math.round(location.accuracy)}m
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                <Button
                  onClick={handleCheckIn}
                  disabled={!canCheckIn || loading}
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-medium disabled:opacity-50"
                >
                  {loading && canCheckIn ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                  )}
                  Check-in
                </Button>

                <Button
                  onClick={handleCheckOut}
                  disabled={!canCheckOut || loading}
                  variant="outline"
                  className="w-full h-12 border-amber-500 text-amber-700 hover:bg-amber-50 font-medium disabled:opacity-50"
                >
                  {loading && canCheckOut ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <LogOut className="w-5 h-5 mr-2" />
                  )}
                  Check-out
                </Button>

                {!canCheckIn && !canCheckOut && (
                  <p className="text-center text-sm text-gray-500">
                    Anda sudah menyelesaikan absensi hari ini
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Section */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              Riwayat Absensi
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowHistory(!showHistory)}
            >
              {showHistory ? 'Sembunyikan' : 'Lihat Semua'}
            </Button>
          </div>
        </CardHeader>
        {showHistory && (
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Tanggal</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Check-in</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Check-out</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Jam Kerja</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRecords.map((record: AttendanceRecord) => (
                    <tr key={record.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm">
                        {format(new Date(record.date), 'dd MMM yyyy', { locale: id })}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {record.checkIn?.time || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {record.checkOut?.time || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {record.workHours > 0 ? `${record.workHours} jam` : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={`${getStatusColor(record.status)} text-xs`}>
                          {getStatusLabel(record.status)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {recentRecords.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        Belum ada riwayat absensi
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default AttendanceTab;
