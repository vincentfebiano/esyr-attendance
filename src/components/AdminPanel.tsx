import { useState, useEffect } from 'react';
import { useAuthStore, useAttendanceStore, useLeaveStore, useReimburseStore, formatRupiah, LEAVE_TYPE_LABELS, CATEGORY_LABELS, useOutsideOfficeStore, type AttendanceRecord, type LeaveRequestData, type ReimburseRequest, type OutsideOfficeRequestData } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Users, 
  Settings,
  Search,
  CheckCircle2, 
  XCircle, 
  Loader2,
  TrendingUp,
  Calendar,
  Wallet,
  MapPin
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

// Data karyawan lengkap
const EMPLOYEES = [
  { id: 'ESYR01', name: 'Teddo Harriscandra', email: 'samte@esyr.co', position: 'CEO', department: 'Owner' },
  { id: 'ESYR02', name: 'Vincent Febiano Halim', email: 'vincent@esyr.co', position: 'COO', department: 'Owner' },
  { id: 'ESYR04', name: 'Ruth Anastasia', email: 'ruth.bkc@gmail.com', position: 'Senior Graphic Designer', department: 'Creative' },
  { id: 'ESYR05', name: 'Alwan Kurniawan', email: 'alwan.kurniawan87@gmail.com', position: 'Social Media Officer', department: 'Creative' },
  { id: 'ESYR06', name: 'Jeslin Saphira', email: 'saphirajeslin@gmail.com', position: 'SMO', department: 'Creative' },
  { id: 'ESYR07', name: 'Bagus Ferdinand Adiansyah', email: 'bagusferdinand.work@gmail.com', position: 'Graphic Designer', department: 'Creative' },
  { id: 'ESYR08', name: 'Rizka Novelia Permata Citra', email: 'rizka@esyr.co', position: 'Senior Sosial Media Planner & Strategist', department: 'Creative' },
  { id: 'INTR01', name: 'Clayton Halim', email: 'claytonhalimpart2@gmail.com', position: 'Intern Graphic Designer', department: 'Creative' },
  { id: 'ESYR09', name: 'Vynetta Yrvinne Basia', email: 'vinsensia.vivien@gmail.com', position: 'SMO', department: 'Owner' },
  { id: 'ESYR10', name: 'Lisa Charisa Setiadi', email: 'lisacharisasetiadi@gmail.com', position: 'Senior Strategic Planner & Social Media Analyst', department: 'Owner' },
  { id: 'ESYR11', name: 'Jessica Amanda Putri', email: 'jea.amanda2002@gmail.com', position: 'Jr Graphic Designer', department: 'Owner' },
];

export const AdminPanel = () => {
  const { user } = useAuthStore();
  const { 
    getAllRecords, 
    officeLocation, 
    workSchedule,
    updateOfficeLocation,
    updateWorkSchedule 
  } = useAttendanceStore();
  const { 
    getPendingLeaves, 
    approveLeave, 
    rejectLeave,
    getAllLeaves 
  } = useLeaveStore();
  const { 
    getPendingReimburses, 
    approveReimburse, 
    rejectReimburse,
    getAllReimburses 
  } = useReimburseStore();
  const {
    getPendingRequests,
    approveRequest,
    rejectRequest,
    getAllRequests
  } = useOutsideOfficeStore();
  
  const [activeTab, setActiveTab] = useState('approvals');
  const [loading, setLoading] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectingItem, setRejectingItem] = useState<{ id: string; type: 'leave' | 'reimburse' | 'outside' } | null>(null);
  
  // Async data states
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [allLeaves, setAllLeaves] = useState<LeaveRequestData[]>([]);
  const [allReimburses, setAllReimburses] = useState<ReimburseRequest[]>([]);
  const [allOutsideRequests, setAllOutsideRequests] = useState<OutsideOfficeRequestData[]>([]);
  
  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    checkInTime: workSchedule.checkInTime,
    checkOutTime: workSchedule.checkOutTime,
    toleranceMinutes: workSchedule.toleranceMinutes,
    officeLat: officeLocation.latitude.toString(),
    officeLng: officeLocation.longitude.toString(),
    officeRadius: officeLocation.radius.toString(),
    officeAddress: officeLocation.address,
  });

  // Fetch async data on mount
  useEffect(() => {
    const fetchData = async () => {
      const [records, leaves, reimburses, outsideReqs] = await Promise.all([
        getAllRecords(),
        getAllLeaves(),
        getAllReimburses(),
        getAllRequests(),
      ]);
      setAllRecords(records);
      setAllLeaves(leaves);
      setAllReimburses(reimburses);
      setAllOutsideRequests(outsideReqs);
    };
    fetchData();
  }, [getAllRecords, getAllLeaves, getAllReimburses, getAllRequests]);

  const pendingLeaves = getPendingLeaves();
  const pendingReimburses = getPendingReimburses();
  const pendingOutsideRequests = getPendingRequests();

  const handleApproveLeave = async (leaveId: string) => {
    if (!user) return;
    setLoading(leaveId);
    await approveLeave(leaveId, user.name);
    setLoading(null);
    // Refresh leaves
    const leaves = await getAllLeaves();
    setAllLeaves(leaves);
  };

  const handleRejectLeave = async () => {
    if (!user || !rejectingItem) return;
    setLoading(rejectingItem.id);
    await rejectLeave(rejectingItem.id, user.name, rejectionReason);
    setLoading(null);
    setRejectingItem(null);
    setRejectionReason('');
    // Refresh leaves
    const leaves = await getAllLeaves();
    setAllLeaves(leaves);
  };

  const handleApproveReimburse = async (reimburseId: string) => {
    if (!user) return;
    setLoading(reimburseId);
    await approveReimburse(reimburseId, user.name);
    setLoading(null);
    // Refresh reimburses
    const reimburses = await getAllReimburses();
    setAllReimburses(reimburses);
  };

  const handleRejectReimburse = async () => {
    if (!user || !rejectingItem) return;
    setLoading(rejectingItem.id);
    await rejectReimburse(rejectingItem.id, user.name, rejectionReason);
    setLoading(null);
    setRejectingItem(null);
    setRejectionReason('');
    // Refresh reimburses
    const reimburses = await getAllReimburses();
    setAllReimburses(reimburses);
  };

  const handleApproveOutside = async (requestId: string) => {
    if (!user) return;
    setLoading(requestId);
    await approveRequest(requestId, user.name);
    setLoading(null);
    // Refresh outside requests
    const outsideReqs = await getAllRequests();
    setAllOutsideRequests(outsideReqs);
  };

  const handleRejectOutside = async () => {
    if (!user || !rejectingItem) return;
    setLoading(rejectingItem.id);
    await rejectRequest(rejectingItem.id, user.name, rejectionReason);
    setLoading(null);
    setRejectingItem(null);
    setRejectionReason('');
    // Refresh outside requests
    const outsideReqs = await getAllRequests();
    setAllOutsideRequests(outsideReqs);
  };

  const handleSaveSettings = () => {
    updateWorkSchedule(
      settingsForm.checkInTime,
      settingsForm.checkOutTime,
      parseInt(settingsForm.toleranceMinutes.toString())
    );
    updateOfficeLocation(
      parseFloat(settingsForm.officeLat),
      parseFloat(settingsForm.officeLng),
      parseInt(settingsForm.officeRadius),
      settingsForm.officeAddress
    );
    setShowSettings(false);
  };

  const filteredEmployees = EMPLOYEES.filter(e => 
    e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.position.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="border-0 shadow-sm bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-600 mb-1">Cuti Menunggu</p>
            <p className="text-2xl font-bold text-emerald-700">{pendingLeaves.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-amber-50">
          <CardContent className="p-4">
            <p className="text-xs text-amber-600 mb-1">Reimburse Menunggu</p>
            <p className="text-2xl font-bold text-amber-700">{pendingReimburses.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-600 mb-1">Outside Office Menunggu</p>
            <p className="text-2xl font-bold text-blue-700">{pendingOutsideRequests.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-purple-50">
          <CardContent className="p-4">
            <p className="text-xs text-purple-600 mb-1">Total Karyawan</p>
            <p className="text-2xl font-bold text-purple-700">{EMPLOYEES.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gray-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-600 mb-1">Absensi Hari Ini</p>
            <p className="text-2xl font-bold text-gray-700">
              {allRecords.filter(r => r.date === new Date().toISOString().split('T')[0]).length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex justify-between items-center mb-4">
          <TabsList className="bg-white border border-gray-200">
            <TabsTrigger value="approvals">Persetujuan</TabsTrigger>
            <TabsTrigger value="employees">Karyawan</TabsTrigger>
            <TabsTrigger value="reports">Laporan</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" onClick={() => setShowSettings(true)}>
            <Settings className="w-4 h-4 mr-2" />
            Pengaturan
          </Button>
        </div>

        <TabsContent value="approvals" className="space-y-4">
          {/* Pending Leaves */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gray-500" />
                Pengajuan Cuti Menunggu ({pendingLeaves.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaves.length > 0 ? (
                <div className="space-y-3">
                  {pendingLeaves.map((leave) => (
                    <div key={leave.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{leave.userName}</span>
                          <Badge variant="secondary">{LEAVE_TYPE_LABELS[leave.type]}</Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {format(new Date(leave.startDate), 'dd MMM', { locale: id })} - {format(new Date(leave.endDate), 'dd MMM yyyy', { locale: id })}
                          {' '}({leave.days} hari)
                        </p>
                        <p className="text-sm text-gray-600 mt-1">{leave.reason}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => setRejectingItem({ id: leave.id, type: 'leave' })}
                          disabled={loading === leave.id}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleApproveLeave(leave.id)}
                          disabled={loading === leave.id}
                        >
                          {loading === leave.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">Tidak ada pengajuan cuti menunggu</p>
              )}
            </CardContent>
          </Card>

          {/* Pending Reimburses */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Wallet className="w-5 h-5 text-gray-500" />
                Pengajuan Reimburse Menunggu ({pendingReimburses.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingReimburses.length > 0 ? (
                <div className="space-y-3">
                  {pendingReimburses.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{item.userName}</span>
                          <Badge variant="secondary">{CATEGORY_LABELS[item.category]}</Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {format(new Date(item.date), 'dd MMM yyyy', { locale: id })}
                        </p>
                        <p className="text-lg font-semibold text-teal-600 mt-1">
                          {formatRupiah(item.amount)}
                        </p>
                        <p className="text-sm text-gray-600">{item.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => setRejectingItem({ id: item.id, type: 'reimburse' })}
                          disabled={loading === item.id}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleApproveReimburse(item.id)}
                          disabled={loading === item.id}
                        >
                          {loading === item.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">Tidak ada pengajuan reimburse menunggu</p>
              )}
            </CardContent>
          </Card>

          {/* Pending Outside Office */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-gray-500" />
                Pengajuan Outside Office Menunggu ({pendingOutsideRequests.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingOutsideRequests.length > 0 ? (
                <div className="space-y-3">
                  {pendingOutsideRequests.map((req) => (
                    <div key={req.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{req.userName}</span>
                          <Badge variant="secondary">Outside Office</Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {format(new Date(req.date), 'dd MMM yyyy', { locale: id })}
                          {' '}({req.checkInTime} - {req.checkOutTime})
                        </p>
                        <p className="text-sm font-medium text-gray-700 mt-1">{req.location}</p>
                        <p className="text-sm text-gray-600">{req.purpose}</p>
                        <p className="text-xs text-gray-500 mt-1">{req.reason}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => setRejectingItem({ id: req.id, type: 'outside' })}
                          disabled={loading === req.id}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleApproveOutside(req.id)}
                          disabled={loading === req.id}
                        >
                          {loading === req.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">Tidak ada pengajuan outside office menunggu</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="employees">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-gray-500" />
                  Daftar Karyawan
                </CardTitle>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Cari karyawan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">ID</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Nama</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Email</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Posisi</th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">Departemen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm font-medium">{emp.id}</td>
                        <td className="py-3 px-4 text-sm">{emp.name}</td>
                        <td className="py-3 px-4 text-sm text-gray-500">{emp.email}</td>
                        <td className="py-3 px-4 text-sm">{emp.position}</td>
                        <td className="py-3 px-4 text-sm">
                          <Badge variant="secondary">{emp.department}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-gray-500" />
                Ringkasan Laporan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-2">Total Absensi</p>
                  <p className="text-2xl font-bold">{allRecords.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-2">Total Pengajuan Cuti</p>
                  <p className="text-2xl font-bold">{allLeaves.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-2">Total Reimburse</p>
                  <p className="text-2xl font-bold">{formatRupiah(allReimburses.reduce((sum: number, r: ReimburseRequest) => sum + r.amount, 0))}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-2">Total Outside Office</p>
                  <p className="text-2xl font-bold">{allOutsideRequests.filter(r => r.status === 'approved').length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Pengaturan Sistem</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Jadwal Kerja</Label>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs">Jam Masuk</Label>
                  <Input
                    type="time"
                    value={settingsForm.checkInTime}
                    onChange={(e) => setSettingsForm({ ...settingsForm, checkInTime: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Jam Pulang</Label>
                  <Input
                    type="time"
                    value={settingsForm.checkOutTime}
                    onChange={(e) => setSettingsForm({ ...settingsForm, checkOutTime: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Toleransi (menit)</Label>
                  <Input
                    type="number"
                    value={settingsForm.toleranceMinutes}
                    onChange={(e) => setSettingsForm({ ...settingsForm, toleranceMinutes: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Lokasi Kantor</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Latitude</Label>
                  <Input
                    value={settingsForm.officeLat}
                    onChange={(e) => setSettingsForm({ ...settingsForm, officeLat: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Longitude</Label>
                  <Input
                    value={settingsForm.officeLng}
                    onChange={(e) => setSettingsForm({ ...settingsForm, officeLng: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Radius (meter)</Label>
                <Input
                  value={settingsForm.officeRadius}
                  onChange={(e) => setSettingsForm({ ...settingsForm, officeRadius: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">Alamat</Label>
                <Input
                  value={settingsForm.officeAddress}
                  onChange={(e) => setSettingsForm({ ...settingsForm, officeAddress: e.target.value })}
                />
              </div>
            </div>
            <Button onClick={handleSaveSettings} className="w-full bg-teal-600 hover:bg-teal-700">
              Simpan Pengaturan
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={!!rejectingItem} onOpenChange={() => setRejectingItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alasan Penolakan</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <Textarea
              placeholder="Masukkan alasan penolakan..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setRejectingItem(null)}>
                Batal
              </Button>
              <Button 
                className="flex-1 bg-red-600 hover:bg-red-700" 
                onClick={() => {
                  if (rejectingItem?.type === 'leave') handleRejectLeave();
                  else if (rejectingItem?.type === 'reimburse') handleRejectReimburse();
                  else if (rejectingItem?.type === 'outside') handleRejectOutside();
                }}
                disabled={!rejectionReason.trim()}
              >
                Tolak
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
