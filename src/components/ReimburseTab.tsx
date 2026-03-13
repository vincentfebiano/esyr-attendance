import { useState, useEffect } from 'react';
import { useAuthStore, useReimburseStore, formatRupiah, formatRupiahInput, parseRupiahInput } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Wallet, 
  Plus, 
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const CATEGORIES = [
  { value: 'transport' as const, label: 'Transportasi', icon: '🚗', color: 'bg-blue-100 text-blue-700' },
  { value: 'meal' as const, label: 'Makanan', icon: '🍽️', color: 'bg-orange-100 text-orange-700' },
  { value: 'parking' as const, label: 'Parkir', icon: '🅿️', color: 'bg-green-100 text-green-700' },
  { value: 'toll' as const, label: 'Tol', icon: '🛣️', color: 'bg-purple-100 text-purple-700' },
  { value: 'accommodation' as const, label: 'Akomodasi', icon: '🏨', color: 'bg-pink-100 text-pink-700' },
  { value: 'other' as const, label: 'Lainnya', icon: '📋', color: 'bg-gray-100 text-gray-700' },
];

interface ReimburseStats {
  total: number;
  totalAmount: number;
  approved: number;
  approvedAmount: number;
  pending: number;
  pendingAmount: number;
  paid: number;
  paidAmount: number;
}

export const ReimburseTab = () => {
  const { user } = useAuthStore();
  const { 
    submitReimburse, 
    getUserReimburses,
    getReimburseStats,
    fetchReimburses
  } = useReimburseStore();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [stats, setStats] = useState<ReimburseStats | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    category: 'transport' as 'transport' | 'meal' | 'parking' | 'toll' | 'accommodation' | 'other',
    date: '',
    amount: '',
    description: '',
  });
  
  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      if (user) {
        await fetchReimburses();
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1;
        const currentYear = currentDate.getFullYear();
        const statsData = await getReimburseStats(user.id, currentMonth, currentYear);
        setStats(statsData);
      }
    };
    fetchData();
  }, [user, getReimburseStats, fetchReimburses]);
  
  const userReimburses = user ? getUserReimburses(user.id) : [];

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatRupiahInput(e.target.value);
    setFormData({ ...formData, amount: formatted });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    
    const amount = parseRupiahInput(formData.amount);
    
    const result = await submitReimburse({
      userId: user.id,
      userName: user.name,
      category: formData.category,
      date: formData.date,
      amount,
      description: formData.description,
    });
    
    setMessage({ 
      type: result.success ? 'success' : 'error', 
      text: result.message 
    });
    
    if (result.success) {
      setFormData({ category: 'transport', date: '', amount: '', description: '' });
      // Refresh stats
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      const statsData = await getReimburseStats(user.id, currentMonth, currentYear);
      setStats(statsData);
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
      case 'paid':
        return <Badge className="bg-blue-100 text-blue-700">Dibayar</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-700">Menunggu</Badge>;
      default:
        return <Badge variant="secondary">-</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    const catInfo = CATEGORIES.find(c => c.value === category);
    return (
      <Badge className={catInfo?.color || 'bg-gray-100 text-gray-700'}>
        <span className="mr-1">{catInfo?.icon}</span>
        {catInfo?.label || category}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm bg-amber-50">
          <CardContent className="p-4">
            <p className="text-xs text-amber-600 mb-1">Total Bulan Ini</p>
            <p className="text-lg font-bold text-amber-700">{formatRupiah(stats?.totalAmount || 0)}</p>
            <p className="text-xs text-amber-500">{stats?.total || 0} pengajuan</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-600 mb-1">Disetujui</p>
            <p className="text-lg font-bold text-emerald-700">{formatRupiah(stats?.approvedAmount || 0)}</p>
            <p className="text-xs text-emerald-500">{stats?.approved || 0} pengajuan</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-600 mb-1">Dibayar</p>
            <p className="text-lg font-bold text-blue-700">{formatRupiah(stats?.paidAmount || 0)}</p>
            <p className="text-xs text-blue-500">{stats?.paid || 0} pengajuan</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gray-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-600 mb-1">Menunggu</p>
            <p className="text-lg font-bold text-gray-700">{formatRupiah(stats?.pendingAmount || 0)}</p>
            <p className="text-xs text-gray-500">{stats?.pending || 0} pengajuan</p>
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
              Ajukan Reimburse
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajukan Reimburse</DialogTitle>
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
                <Label>Kategori</Label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: cat.value })}
                      className={`p-2 rounded-lg border text-center text-sm transition-all ${
                        formData.category === cat.value
                          ? 'border-teal-500 bg-teal-50 text-teal-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="text-lg block mb-1">{cat.icon}</span>
                      <span className="text-xs">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Tanggal</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Nominal (Rp)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">Rp</span>
                  <Input
                    id="amount"
                    type="text"
                    value={formData.amount}
                    onChange={handleAmountChange}
                    placeholder="0"
                    required
                    className="pl-10"
                  />
                </div>
                {formData.amount && (
                  <p className="text-xs text-gray-500">
                    {formatRupiah(parseRupiahInput(formData.amount))}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Jelaskan detail pengeluaran..."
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

      {/* Reimburse History Table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Tanggal</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Kategori</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Nominal</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Deskripsi</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {userReimburses.map((item) => (
                  <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">
                      {format(new Date(item.date), 'dd MMM yyyy', { locale: id })}
                    </td>
                    <td className="py-3 px-4">
                      {getCategoryBadge(item.category)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium">
                      {formatRupiah(item.amount)}
                    </td>
                    <td className="py-3 px-4 text-sm max-w-xs truncate">
                      {item.description}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(item.status)}
                    </td>
                  </tr>
                ))}
                {userReimburses.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <Wallet className="w-8 h-8 text-gray-300" />
                        <p>Belum ada pengajuan reimburse</p>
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

export default ReimburseTab;
