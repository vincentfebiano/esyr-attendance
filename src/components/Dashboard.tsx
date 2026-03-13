import { useState, useEffect } from 'react';
import { useAuthStore, useAttendanceStore, useLeaveStore, useReimburseStore, useNotificationStore, useEmployeeStore, useOutsideOfficeStore, useTaskStore, useBroadcastStore, type AttendanceRecord } from '@/store';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  Calendar, 
  Wallet, 
  Bell, 
  LogOut, 
  TrendingUp,
  Users,
  MapPin,
  Gift,
  CheckCircle2,
  XCircle,
  Briefcase,
  Cake,
  ClipboardList,
  Megaphone,
  BarChart3
} from 'lucide-react';
import { AttendanceTab } from './AttendanceTab';
import { LeaveTab } from './LeaveTab';
import { ReimburseTab } from './ReimburseTab';
import { OutsideOfficeTab } from './OutsideOfficeTab';
import { TasksTab } from './TasksTab';
import { DailyReportTab } from './DailyReportTab';
import { BroadcastTab } from './BroadcastTab';
import { AdminPanel } from './AdminPanel';
import { EmployeeManagement } from './EmployeeManagement';
import { CalendarView } from './CalendarView';
import { NotificationsPanel } from './NotificationsPanel';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

interface DashboardProps {
  onLogout: () => void;
}

interface LeaveBalance {
  annual: number;
  sick: number;
}

interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  waitingReview: number;
  done: number;
  overdue: number;
  urgent: number;
}

export const Dashboard = ({ onLogout }: DashboardProps) => {
  const { user, isSuperAdmin, isAdmin } = useAuthStore();
  const { getTodayRecord, getAllRecords } = useAttendanceStore();
  const { getLeaveBalance, getPendingLeaves } = useLeaveStore();
  const { getPendingReimburses } = useReimburseStore();
  const { getUnreadCount } = useNotificationStore();
  const { getBirthdaysThisMonth, getActiveEmployees } = useEmployeeStore();
  const { getPendingRequests, getTodayApprovedRequests } = useOutsideOfficeStore();
  const { getTaskStats, getTasksForToday, tasks, fetchTasks } = useTaskStore();
  const { getRecentBroadcasts } = useBroadcastStore();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Async data states
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance>({ annual: 12, sick: 12 });
  const [taskStats, setTaskStats] = useState<TaskStats>({ total: 0, todo: 0, inProgress: 0, waitingReview: 0, done: 0, overdue: 0, urgent: 0 });
  const [todayTasks, setTodayTasks] = useState<ReturnType<typeof getTasksForToday>>([]);
  
  // Fetch async data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all data in parallel
        const [records] = await Promise.all([
          getAllRecords(),
          fetchTasks(),
        ]);
        setAllRecords(records);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };
    
    fetchData();
  }, [getAllRecords, fetchTasks]);
  
  // Update derived data when dependencies change
  useEffect(() => {
    if (user) {
      getLeaveBalance(user.id).then(setLeaveBalance);
      setTaskStats(getTaskStats(user.id));
      setTodayTasks(getTasksForToday(user.id));
    }
  }, [user, getLeaveBalance, getTaskStats, getTasksForToday, tasks]);
  
  const todayRecord = user ? getTodayRecord(user.id) : undefined;
  const unreadCount = user ? getUnreadCount(user.id) : 0;
  
  // Get current date
  const currentDate = new Date();
  const today = currentDate.toISOString().split('T')[0];
  
  // Dashboard data
  const todayRecords = allRecords.filter(r => r.date === today);
  const checkedInToday = todayRecords.filter(r => r.checkIn);
  const notCheckedInToday = getActiveEmployees().filter(e => 
    !todayRecords.find(r => r.userId === e.id)
  );
  const pendingLeaves = getPendingLeaves();
  const pendingReimburses = getPendingReimburses();
  const pendingOutsideRequests = getPendingRequests();
  const birthdaysThisMonth = getBirthdaysThisMonth();
  const todayOutsideOffice = getTodayApprovedRequests();
  const urgentTasks = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done');
  const recentBroadcasts = getRecentBroadcasts(3);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getEmployeeName = (userId: string) => {
    const employees = getActiveEmployees();
    const employee = employees.find(e => e.id === userId);
    return employee?.full_name || userId;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Hadir</Badge>;
      case 'late':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Terlambat</Badge>;
      case 'absent':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Tidak Hadir</Badge>;
      case 'on_leave':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Cuti</Badge>;
      default:
        return <Badge variant="secondary">Belum Absen</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">E</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold text-gray-900">ESYR HRIS</h1>
                <p className="text-xs text-gray-500">HR & Task Management</p>
              </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-3">
              {/* Notifications */}
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* User Profile */}
              <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.position}</p>
                </div>
                <Avatar className="w-9 h-9 bg-teal-100">
                  <AvatarFallback className="bg-teal-600 text-white text-sm font-medium">
                    {user?.name ? getInitials(user.name) : 'U'}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={onLogout}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Keluar"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Notifications Panel */}
      {showNotifications && (
        <NotificationsPanel onClose={() => setShowNotifications(false)} />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-1">
            Selamat Datang, {user?.name.split(' ')[0]}!
          </h2>
          <p className="text-gray-500 text-sm">
            {new Date().toLocaleDateString('id-ID', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white border border-gray-200 p-1 w-full justify-start overflow-x-auto flex-wrap">
            <TabsTrigger 
              value="dashboard" 
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="tasks" 
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <ClipboardList className="w-4 h-4 mr-2" />
              Tasks
            </TabsTrigger>
            <TabsTrigger 
              value="attendance" 
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <Clock className="w-4 h-4 mr-2" />
              Absensi
            </TabsTrigger>
            <TabsTrigger 
              value="outside"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Outside
            </TabsTrigger>
            <TabsTrigger 
              value="leave"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Cuti
            </TabsTrigger>
            <TabsTrigger 
              value="reimburse"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Reimburse
            </TabsTrigger>
            <TabsTrigger 
              value="daily-report"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Daily Report
            </TabsTrigger>
            <TabsTrigger 
              value="calendar"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Kalender
            </TabsTrigger>
            <TabsTrigger 
              value="broadcast"
              className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
            >
              <Megaphone className="w-4 h-4 mr-2" />
              Pengumuman
            </TabsTrigger>
            {(isSuperAdmin() || isAdmin()) && (
              <TabsTrigger 
                value="admin"
                className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
              >
                <Users className="w-4 h-4 mr-2" />
                Admin
              </TabsTrigger>
            )}
            {isSuperAdmin() && (
              <TabsTrigger 
                value="employees"
                className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700"
              >
                <Briefcase className="w-4 h-4 mr-2" />
                Karyawan
              </TabsTrigger>
            )}
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-4 space-y-4">
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Status Hari Ini</p>
                      <div className="mt-0.5">{getStatusBadge(todayRecord?.status || 'not_set')}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <ClipboardList className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Task Hari Ini</p>
                      <p className="text-lg font-semibold text-gray-900">{todayTasks.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Sisa Cuti</p>
                      <p className="text-lg font-semibold text-gray-900">{leaveBalance.annual} hari</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Task Progress</p>
                      <p className="text-lg font-semibold text-gray-900">{taskStats.inProgress}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Task Stats Row */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              <Card className="border-0 shadow-sm bg-gray-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-gray-700">{taskStats.total}</p>
                  <p className="text-xs text-gray-500">Total Task</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-blue-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-blue-700">{taskStats.todo}</p>
                  <p className="text-xs text-blue-500">To Do</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-amber-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-amber-700">{taskStats.inProgress}</p>
                  <p className="text-xs text-amber-500">In Progress</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-purple-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-purple-700">{taskStats.waitingReview}</p>
                  <p className="text-xs text-purple-500">Review</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-emerald-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-emerald-700">{taskStats.done}</p>
                  <p className="text-xs text-emerald-500">Done</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-red-50">
                <CardContent className="p-3 text-center">
                  <p className="text-xl font-bold text-red-700">{taskStats.overdue + taskStats.urgent}</p>
                  <p className="text-xs text-red-500">Urgent</p>
                </CardContent>
              </Card>
            </div>

            {/* Admin Widgets - Only for Admin/Superadmin */}
            {(isSuperAdmin() || isAdmin()) && (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Who's Checked In */}
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        Sudah Check-in ({checkedInToday.length})
                      </h3>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {checkedInToday.map(record => (
                        <div key={record.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                              <span className="text-xs font-medium text-teal-700">
                                {getInitials(getEmployeeName(record.userId))}
                              </span>
                            </div>
                            <span className="text-sm">{getEmployeeName(record.userId)}</span>
                          </div>
                          <span className="text-xs text-gray-500">{record.checkIn?.time}</span>
                        </div>
                      ))}
                      {checkedInToday.length === 0 && (
                        <p className="text-center text-gray-400 text-sm py-4">Belum ada yang check-in</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Who's Not Checked In */}
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold flex items-center gap-2">
                        <XCircle className="w-5 h-5 text-red-500" />
                        Belum Check-in ({notCheckedInToday.length})
                      </h3>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {notCheckedInToday.map(employee => (
                        <div key={employee.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-gray-600">
                              {getInitials(employee.full_name)}
                            </span>
                          </div>
                          <span className="text-sm">{employee.full_name}</span>
                        </div>
                      ))}
                      {notCheckedInToday.length === 0 && (
                        <p className="text-center text-gray-400 text-sm py-4">Semua sudah check-in</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Pending Approvals */}
            {(isSuperAdmin() || isAdmin()) && (pendingLeaves.length > 0 || pendingReimburses.length > 0 || pendingOutsideRequests.length > 0) && (
              <Card className="border-0 shadow-sm bg-amber-50">
                <CardContent className="p-4">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <Bell className="w-5 h-5 text-amber-600" />
                    Menunggu Persetujuan
                  </h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    {pendingLeaves.length > 0 && (
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-sm text-gray-500">Cuti/Izin</p>
                        <p className="text-2xl font-bold text-amber-600">{pendingLeaves.length}</p>
                      </div>
                    )}
                    {pendingReimburses.length > 0 && (
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-sm text-gray-500">Reimburse</p>
                        <p className="text-2xl font-bold text-amber-600">{pendingReimburses.length}</p>
                      </div>
                    )}
                    {pendingOutsideRequests.length > 0 && (
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-sm text-gray-500">Outside Office</p>
                        <p className="text-2xl font-bold text-amber-600">{pendingOutsideRequests.length}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Urgent Tasks */}
            {urgentTasks.length > 0 && (
              <Card className="border-0 shadow-sm bg-red-50">
                <CardContent className="p-4">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <ClipboardList className="w-5 h-5 text-red-600" />
                    Task Urgent ({urgentTasks.length})
                  </h3>
                  <div className="space-y-2">
                    {urgentTasks.slice(0, 3).map(task => (
                      <div key={task.id} className="flex items-center justify-between p-3 bg-white rounded-lg">
                        <div>
                          <p className="font-medium text-sm">{task.title}</p>
                          <p className="text-xs text-gray-500">Deadline: {task.deadline ? format(new Date(task.deadline), 'dd MMM yyyy', { locale: id }) : 'Tidak ada'}</p>
                        </div>
                        <Badge className="bg-red-100 text-red-700">Urgent</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Today's Outside Office */}
            {todayOutsideOffice.length > 0 && (
              <Card className="border-0 shadow-sm bg-purple-50">
                <CardContent className="p-4">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <MapPin className="w-5 h-5 text-purple-600" />
                    Outside Office Hari Ini ({todayOutsideOffice.length})
                  </h3>
                  <div className="space-y-2">
                    {todayOutsideOffice.map(req => (
                      <div key={req.id} className="flex items-center justify-between p-3 bg-white rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-purple-700">
                              {getInitials(req.userName)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-sm">{req.userName}</p>
                            <p className="text-xs text-gray-500">{req.location}</p>
                          </div>
                        </div>
                        <Badge className={req.actualCheckIn ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                          {req.actualCheckIn ? 'On Progress' : 'Belum Check-in'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Broadcasts */}
            {recentBroadcasts.length > 0 && (
              <Card className="border-0 shadow-sm bg-blue-50">
                <CardContent className="p-4">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <Megaphone className="w-5 h-5 text-blue-600" />
                    Pengumuman Terbaru
                  </h3>
                  <div className="space-y-2">
                    {recentBroadcasts.map(broadcast => (
                      <div key={broadcast.id} className="p-3 bg-white rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className="bg-blue-100 text-blue-700 text-xs">
                            {broadcast.targetType === 'all' ? 'Semua' : broadcast.targetDepartment}
                          </Badge>
                        </div>
                        <p className="font-medium text-sm">{broadcast.title}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {format(new Date(broadcast.createdAt), 'dd MMM yyyy', { locale: id })}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Birthdays This Month */}
            {birthdaysThisMonth.length > 0 && (
              <Card className="border-0 shadow-sm bg-pink-50">
                <CardContent className="p-4">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <Cake className="w-5 h-5 text-pink-600" />
                    Ulang Tahun Bulan Ini 🎉
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {birthdaysThisMonth.map(employee => {
                      const birthDate = employee.birth_date ? new Date(employee.birth_date) : null;
                      const isToday = birthDate && birthDate.getDate() === currentDate.getDate();
                      return (
                        <div 
                          key={employee.id} 
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isToday ? 'bg-pink-200' : 'bg-white'}`}
                        >
                          <Gift className={`w-4 h-4 ${isToday ? 'text-pink-700' : 'text-pink-500'}`} />
                          <span className="text-sm font-medium">{employee.full_name}</span>
                          <span className="text-xs text-gray-500">
                            {birthDate ? format(birthDate, 'dd MMM', { locale: id }) : '-'}
                          </span>
                          {isToday && <Badge className="bg-pink-600 text-white text-xs">Hari Ini!</Badge>}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="tasks" className="mt-4">
            <TasksTab />
          </TabsContent>

          <TabsContent value="attendance" className="mt-4">
            <AttendanceTab />
          </TabsContent>

          <TabsContent value="outside" className="mt-4">
            <OutsideOfficeTab />
          </TabsContent>

          <TabsContent value="leave" className="mt-4">
            <LeaveTab />
          </TabsContent>

          <TabsContent value="reimburse" className="mt-4">
            <ReimburseTab />
          </TabsContent>

          <TabsContent value="daily-report" className="mt-4">
            <DailyReportTab />
          </TabsContent>

          <TabsContent value="calendar" className="mt-4">
            <CalendarView />
          </TabsContent>

          <TabsContent value="broadcast" className="mt-4">
            <BroadcastTab />
          </TabsContent>

          {(isSuperAdmin() || isAdmin()) && (
            <TabsContent value="admin" className="mt-4">
              <AdminPanel />
            </TabsContent>
          )}

          {isSuperAdmin() && (
            <TabsContent value="employees" className="mt-4">
              <EmployeeManagement />
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
