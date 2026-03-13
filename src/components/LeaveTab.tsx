import { useState, useEffect } from 'react';
import { useAuthStore, useLeaveStore } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Calendar, 
  Plus, 
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const LEAVE_TYPES = [
  { value: 'annual' as const, label: 'Cuti Tahunan', color: 'bg-blue-100 text-blue-700' },
  { value: 'sick' as const, label: 'Sakit', color: 'bg-red-100 text-red-700' },
  { value: 'important_reason' as const, label: 'Alasan Penting', color: 'bg-amber-100 text-amber-700' },
  { value: 'maternity' as const, label: 'Melahirkan', color: 'bg-pink-100 text-pink-700' },
  { value: 'other' as const, label: 'Lainnya', color: 'bg-gray-100 text-gray-700' },
];

interface LeaveStats {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  sickDays: number;
  annualDays: number;
}

interface LeaveBalance {
  annual: number;
  sick: number;
}

export const LeaveTab = () => {
  const { user } = useAuthStore();
  const { 
    submitLeave, 
    getUserLeaves, 
    getLeaveBalance,
    getLeaveStats,
    fetchLeaves
  } = useLeaveStore();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance>({ annual: 12, sick: 12 });
  const [leaveStats, setLeaveStats] = useState<LeaveStats | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    type: 'annual' as 'annual' | 'sick' | 'important_reason' | 'maternity' | 'other',
    startDate: '',
    endDate: '',
    reason: '',
  });
  
  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      if (user) {
        await fetchLeaves();
        const balance = await getLeaveBalance(user.id);
        setLeaveBalance(balance);
        const currentYear = new Date().getFullYear();
        const stats = await getLeaveStats(user.id, currentYear);
        setLeaveStats(stats);
      }
    };
    fetchData();
  }, [user, getLeaveBalance, getLeaveStats, fetchLeaves]);
  
  const userLeaves = user ? getUserLeaves(user.id) : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    
    const result = await submitLeave({
      userId: user.id,
      userName: user.name,
      type: formData.type,
      startDate: formData.startDate,
      endDate: formData.endDate,
      reason: formData.reason,
    });
    
    setMessage({ 
      type: result.success ? 'success' : 'error', 
      text: result.message 
    });
    
    if (result.success) {
      setFormData({ type: 'annual', startDate: '', endDate: '', reason: '' });
      // Refresh stats
      const balance = await getLeaveBalance(user.id);
      setLeaveBalance(balance);
      const currentYear = new Date().getFullYear();
      const stats = await getLeaveStats(user.id, currentYear);
      setLeaveStats(stats);
      setTimeout(() => {
        setIsDialogOpen(false);
        setMessage(null);
      }, 1500);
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

  const getTypeBadge = (type: string) => {
    const typeInfo = LEAVE_TYPES.find(t => t.value === type);
    return (
      <Badge className={typeInfo?.color || 'bg-gray-100 text-gray-700'}>
        {typeInfo?.label || type}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {/* Leave Balance Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-600 mb-1">Cuti Tahunan</p>
            <p className="text-2xl font-bold text-blue-700">{leaveBalance.annual}</p>
            <p className="text-xs text-blue-500">hari tersisa</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-red-50">
          <CardContent className="p-4">
            <p className="text-xs text-red-600 mb-1">Cuti Sakit</p>
            <p className="text-2xl font-bold text-red-700">{leaveBalance.sick}</p>
            <p className="text-xs text-red-500">hari tersisa</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-600 mb-1">Disetujui</p>
            <p className="text-2xl font-bold text-emerald-700">{leaveStats?.approved || 0}</p>
            <p className="text-xs text-emerald-500">pengajuan tahun ini</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-amber-50">
          <CardContent className="p-4">
            <p className="text-xs text-amber-600 mb-1">Menunggu</p>
            <p className="text-2xl font-bold text-amber-700">{leaveStats?.pending || 0}</p>
            <p className="text-xs text-amber-500">pengajuan</p>
          </CardContent>
        </Card>
      </div>

      {/* Action Bar */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Riwayat Pengajuan</h3>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-teal-600 hover:bg-teal-700">
              <Plus className="w-4 h-4 mr-2" />
              Ajukan Cuti
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajukan Izin/Cuti</DialogTitle>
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
                <Label>Jenis Cuti</Label>
                <div className="grid grid-cols-2 gap-2">
                  {LEAVE_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: type.value })}
                      className={`p-3 rounded-lg border text-left text-sm transition-all ${
                        formData.type === type.value
                          ? 'border-teal-500 bg-teal-50 text-teal-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Tanggal Mulai</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">Tanggal Selesai</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                    min={formData.startDate}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Alasan/Keterangan</Label>
                <Textarea
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Jelaskan alasan pengajuan cuti..."
                  required
                  rows={3}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-teal-600 hover:bg-teal-700"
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

      {/* Leave History Table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Tanggal</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Jenis</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Periode</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Hari</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {userLeaves.map((leave) => (
                  <tr key={leave.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      {format(new Date(leave.createdAt), 'dd MMM yyyy', { locale: id })}
                    </td>
                    <td className="py-3 px-4">
                      {getTypeBadge(leave.type)}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div className="text-xs">
                        <div>{format(new Date(leave.startDate), 'dd MMM', { locale: id })}</div>
                        <div className="text-gray-400">s/d {format(new Date(leave.endDate), 'dd MMM yyyy', { locale: id })}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {leave.days} hari
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(leave.status)}
                    </td>
                  </tr>
                ))}
                {userLeaves.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <Calendar className="w-8 h-8 text-gray-300" />
                        <p>Belum ada pengajuan cuti</p>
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

export default LeaveTab;
