import { useState } from 'react';
import { useAuthStore, useBroadcastStore, useEmployeeStore } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Megaphone, 
  Plus, 
  Send, 
  Users, 
  Building2,
  Loader2,
  Mail,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const BroadcastTab = () => {
  const { user, isSuperAdmin } = useAuthStore();
  const { sendBroadcast, deleteBroadcast, getAllBroadcasts, getBroadcastsForUser } = useBroadcastStore();
  const { getActiveEmployees } = useEmployeeStore();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetType: 'all' as 'all' | 'department',
    targetDepartment: '',
  });

  const employees = getActiveEmployees();
  const departments = [...new Set(employees.map(e => e.department))];
  
  // Get broadcasts based on role
  const broadcasts = isSuperAdmin() 
    ? getAllBroadcasts() 
    : (user ? getBroadcastsForUser(user.id, user.department || '') : []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    
    const result = sendBroadcast({
      title: formData.title,
      content: formData.content,
      sentBy: user.id,
      sentByName: user.name,
      targetType: formData.targetType,
      targetDepartment: formData.targetType === 'department' ? formData.targetDepartment : undefined,
    });
    
    setMessage({ 
      type: result.success ? 'success' : 'error', 
      text: result.message 
    });
    
    if (result.success) {
      setFormData({ 
        title: '', 
        content: '', 
        targetType: 'all', 
        targetDepartment: '' 
      });
      setTimeout(() => {
        setIsDialogOpen(false);
        setMessage(null);
      }, 1500);
    }
    
    setLoading(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus pengumuman ini?')) {
      deleteBroadcast(id);
    }
  };

  const getTargetLabel = (broadcast: typeof broadcasts[0]) => {
    if (broadcast.targetType === 'all') {
      return (
        <Badge className="bg-blue-100 text-blue-700">
          <Users className="w-3 h-3 mr-1" />
          Semua Karyawan
        </Badge>
      );
    }
    return (
      <Badge className="bg-purple-100 text-purple-700">
        <Building2 className="w-3 h-3 mr-1" />
        {broadcast.targetDepartment}
      </Badge>
    );
  };

  // If not superadmin, show read-only view
  if (!isSuperAdmin()) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Pengumuman Internal</h3>
        
        {broadcasts.length > 0 ? (
          <div className="space-y-4">
            {broadcasts.map(broadcast => (
              <Card key={broadcast.id} className="border-0 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        {getTargetLabel(broadcast)}
                        {broadcast.isEmailSent && (
                          <Badge className="bg-emerald-100 text-emerald-700">
                            <Mail className="w-3 h-3 mr-1" />
                            Email Terkirim
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{broadcast.title}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 whitespace-pre-wrap">{broadcast.content}</p>
                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <span>Dikirim oleh:</span>
                      <span className="font-medium">{broadcast.sentByName}</span>
                    </div>
                    <span>
                      {format(new Date(broadcast.createdAt), 'dd MMM yyyy HH:mm', { locale: id })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-400 py-8">
            <Megaphone className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p>Belum ada pengumuman</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Pengumuman Internal</h3>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-teal-600 hover:bg-teal-700">
              <Plus className="w-4 h-4 mr-2" />
              Pengumuman Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Kirim Pengumuman</DialogTitle>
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
                <Label>Target Pengumuman</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, targetType: 'all' })}
                    className={`p-3 rounded-lg border text-left text-sm transition-all ${
                      formData.targetType === 'all'
                        ? 'border-teal-500 bg-teal-50 text-teal-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Users className="w-4 h-4 mb-1" />
                    Semua Karyawan
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, targetType: 'department' })}
                    className={`p-3 rounded-lg border text-left text-sm transition-all ${
                      formData.targetType === 'department'
                        ? 'border-teal-500 bg-teal-50 text-teal-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Building2 className="w-4 h-4 mb-1" />
                    Divisi Tertentu
                  </button>
                </div>
              </div>

              {formData.targetType === 'department' && (
                <div className="space-y-2">
                  <Label>Pilih Divisi</Label>
                  <select
                    value={formData.targetDepartment}
                    onChange={(e) => setFormData({ ...formData, targetDepartment: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-gray-200"
                    required
                  >
                    <option value="">Pilih divisi</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Judul Pengumuman</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Meeting Bulanan"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Isi Pengumuman</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Tulis pengumuman di sini..."
                  rows={5}
                  required
                />
              </div>

              <div className="bg-amber-50 p-3 rounded-lg text-sm text-amber-700">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>Pengumuman juga akan dikirim via email ke target karyawan</span>
                </div>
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
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Kirim Pengumuman
                  </>
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Broadcast List */}
      {broadcasts.length > 0 ? (
        <div className="space-y-4">
          {broadcasts.map(broadcast => (
            <Card key={broadcast.id} className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      {getTargetLabel(broadcast)}
                      {broadcast.isEmailSent ? (
                        <Badge className="bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Email Terkirim
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700">
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Mengirim Email...
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">{broadcast.title}</CardTitle>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(broadcast.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{broadcast.content}</p>
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <span>Dikirim oleh:</span>
                    <span className="font-medium">{broadcast.sentByName}</span>
                  </div>
                  <span>
                    {format(new Date(broadcast.createdAt), 'dd MMM yyyy HH:mm', { locale: id })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center text-gray-400 py-8">
          <Megaphone className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <p>Belum ada pengumuman</p>
          <p className="text-sm">Klik tombol di atas untuk membuat pengumuman baru</p>
        </div>
      )}
    </div>
  );
};

export default BroadcastTab;
