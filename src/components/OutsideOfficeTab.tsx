import { useState, useEffect } from 'react';
import { useAuthStore, useOutsideOfficeStore, useGeolocation } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  MapPin, 
  Plus, 
  CheckCircle2, 
  Loader2,
  Briefcase,
  LogOut
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const OutsideOfficeTab = () => {
  const { user } = useAuthStore();
  const { 
    submitRequest, 
    getUserRequests,
    checkInOutside,
    checkOutOutside,
    getApprovedRequestsForDate,
    fetchRequests
  } = useOutsideOfficeStore();
  const { location, getCurrentPosition, clearError } = useGeolocation();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    date: '',
    checkInTime: '09:00',
    checkOutTime: '18:00',
    location: '',
    reason: '',
    purpose: '',
  });
  
  // Fetch data on mount
  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);
  
  const userRequests = user ? getUserRequests(user.id) : [];
  const today = new Date().toISOString().split('T')[0];
  const todayApprovedRequest = user ? getApprovedRequestsForDate(user.id, today) : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    
    const result = await submitRequest({
      userId: user.id,
      userName: user.name,
      date: formData.date,
      checkInTime: formData.checkInTime,
      checkOutTime: formData.checkOutTime,
      location: formData.location,
      reason: formData.reason,
      purpose: formData.purpose,
    });
    
    setMessage({ 
      type: result.success ? 'success' : 'error', 
      text: result.message 
    });
    
    if (result.success) {
      setFormData({ 
        date: '', 
        checkInTime: '09:00', 
        checkOutTime: '18:00', 
        location: '', 
        reason: '', 
        purpose: '' 
      });
      setTimeout(() => {
        setIsDialogOpen(false);
        setMessage(null);
      }, 1500);
    }
    
    setLoading(false);
  };

  const handleCheckIn = async (requestId: string) => {
    setLoading(true);
    setMessage(null);
    clearError();
    
    const position = await getCurrentPosition();
    
    if (position) {
      const result = await checkInOutside(requestId, position.latitude, position.longitude, position.address);
      setMessage({ 
        type: result.success ? 'success' : 'error', 
        text: result.message 
      });
    } else {
      setMessage({ 
        type: 'error', 
        text: location.error || 'Gagal mendapatkan lokasi' 
      });
    }
    
    setLoading(false);
  };

  const handleCheckOut = async (requestId: string) => {
    setLoading(true);
    setMessage(null);
    clearError();
    
    const position = await getCurrentPosition();
    
    if (position) {
      const result = await checkOutOutside(requestId, position.latitude, position.longitude, position.address);
      setMessage({ 
        type: result.success ? 'success' : 'error', 
        text: result.message 
      });
    } else {
      setMessage({ 
        type: 'error', 
        text: location.error || 'Gagal mendapatkan lokasi' 
      });
    }
    
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-emerald-100 text-emerald-700">Disetujui</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700">Ditolak</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-700">Menunggu</Badge>;
      default:
        return <Badge variant="secondary">-</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Today's Outside Office Status */}
      {todayApprovedRequest && (
        <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Outside Office Hari Ini</h3>
                  <Badge className="bg-emerald-100 text-emerald-700">Disetujui</Badge>
                </div>
                <p className="text-sm text-gray-600">{todayApprovedRequest.location}</p>
                <p className="text-xs text-gray-500 mt-1">{todayApprovedRequest.reason}</p>
              </div>
              <div className="flex gap-2">
                {!todayApprovedRequest.actualCheckIn && (
                  <Button
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={() => handleCheckIn(todayApprovedRequest.id)}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-1" />}
                    Check-in
                  </Button>
                )}
                {todayApprovedRequest.actualCheckIn && !todayApprovedRequest.actualCheckOut && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-blue-500 text-blue-700"
                    onClick={() => handleCheckOut(todayApprovedRequest.id)}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4 mr-1" />}
                    Check-out
                  </Button>
                )}
                {todayApprovedRequest.actualCheckOut && (
                  <Badge className="bg-gray-100 text-gray-700">Selesai</Badge>
                )}
              </div>
            </div>
            
            {todayApprovedRequest.actualCheckIn && (
              <div className="mt-3 pt-3 border-t border-blue-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Check-in:</span>{' '}
                    <span className="font-medium">{todayApprovedRequest.actualCheckIn.time}</span>
                  </div>
                  {todayApprovedRequest.actualCheckOut && (
                    <div>
                      <span className="text-gray-500">Check-out:</span>{' '}
                      <span className="font-medium">{todayApprovedRequest.actualCheckOut.time}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Message Alert */}
      {message && (
        <Alert className={message.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}>
          <AlertDescription className={message.type === 'success' ? 'text-emerald-700' : 'text-red-700'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Action Bar */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Riwayat Outside Office</h3>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Ajukan Outside Office
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajukan Outside Office</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {message && (
                <Alert className={message.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}>
                  <AlertDescription className={message.type === 'success' ? 'text-emerald-700' : 'text-red-700'}>
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="date">Tanggal</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                  min={today}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="checkInTime">Jam Masuk</Label>
                  <Input
                    id="checkInTime"
                    type="time"
                    value={formData.checkInTime}
                    onChange={(e) => setFormData({ ...formData, checkInTime: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkOutTime">Jam Pulang</Label>
                  <Input
                    id="checkOutTime"
                    type="time"
                    value={formData.checkOutTime}
                    onChange={(e) => setFormData({ ...formData, checkOutTime: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Lokasi</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Contoh: Client Meeting di Jakarta"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="purpose">Tujuan/Keperluan</Label>
                <Input
                  id="purpose"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="Contoh: Meeting dengan client ABC"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Alasan Detail</Label>
                <Textarea
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Jelaskan alasan mengapa perlu outside office..."
                  required
                  rows={3}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Mengirim...
                  </>
                ) : (
                  'Kirim Pengajuan'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* History Table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Tanggal</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Lokasi</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Keperluan</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Jam</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {userRequests.map((req) => (
                  <tr key={req.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      {format(new Date(req.date), 'dd MMM yyyy', { locale: id })}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs truncate">
                      {req.location}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs truncate">
                      {req.purpose}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {req.checkInTime} - {req.checkOutTime}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(req.status)}
                    </td>
                  </tr>
                ))}
                {userRequests.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <Briefcase className="w-8 h-8 text-gray-300" />
                        <p>Belum ada pengajuan outside office</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OutsideOfficeTab;
