import { useState } from 'react';
import { useAuthStore, useDailyReportStore } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  User,
  RefreshCw,
  FileText
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const DailyReportTab = () => {
  const { user, isSuperAdmin, isAdmin } = useAuthStore();
  const { generateDailyReport, getReportsByUser, getTeamDailyReports } = useDailyReportStore();
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeView, setActiveView] = useState('my-report');
  
  // Generate today's report
  const todayReport = user ? generateDailyReport(user.id, user.name, selectedDate) : null;
  
  // Get historical reports
  const myReports = user ? getReportsByUser(user.id) : [];
  
  // Get team reports (for admin/superadmin)
  const teamReports = (isSuperAdmin() || isAdmin()) ? getTeamDailyReports(selectedDate) : [];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'task_created':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'task_completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'task_updated':
        return <RefreshCw className="w-4 h-4 text-amber-600" />;
      case 'task_overdue':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'check_in':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'check_out':
        return <Clock className="w-4 h-4 text-gray-600" />;
      default:
        return <FileText className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityLabel = (type: string) => {
    switch (type) {
      case 'task_created':
        return 'Membuat Task';
      case 'task_completed':
        return 'Menyelesaikan Task';
      case 'task_updated':
        return 'Update Task';
      case 'task_overdue':
        return 'Task Overdue';
      case 'check_in':
        return 'Check In';
      case 'check_out':
        return 'Check Out';
      default:
        return 'Aktivitas';
    }
  };

  const renderReport = (report: typeof todayReport) => {
    if (!report) return null;

    return (
      <div className="space-y-4">
        {/* Summary Card */}
        <Card className="border-0 shadow-sm bg-gradient-to-r from-teal-50 to-blue-50">
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-teal-700">{report.summary.tasksCreated}</p>
                <p className="text-xs text-teal-600">Task Dibuat</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-emerald-700">{report.summary.tasksCompleted}</p>
                <p className="text-xs text-emerald-600">Task Selesai</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-700">{report.summary.tasksInProgress}</p>
                <p className="text-xs text-blue-600">In Progress</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-700">{report.summary.tasksOverdue}</p>
                <p className="text-xs text-red-600">Overdue</p>
              </div>
            </div>
            
            {/* Attendance Summary */}
            <div className="mt-4 pt-4 border-t border-teal-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Status Kehadiran</p>
                  <Badge className={
                    report.summary.attendanceStatus === 'present' ? 'bg-emerald-100 text-emerald-700' :
                    report.summary.attendanceStatus === 'late' ? 'bg-amber-100 text-amber-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {report.summary.attendanceStatus === 'present' ? 'Hadir' :
                     report.summary.attendanceStatus === 'late' ? 'Terlambat' :
                     report.summary.attendanceStatus === 'on_leave' ? 'Cuti' : 'Belum Absen'}
                  </Badge>
                </div>
                {report.summary.checkInTime && (
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Check In</p>
                    <p className="font-medium">{report.summary.checkInTime}</p>
                  </div>
                )}
                {report.summary.checkOutTime && (
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Check Out</p>
                    <p className="font-medium">{report.summary.checkOutTime}</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Activity Timeline */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              Timeline Aktivitas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.activities.length > 0 ? (
              <div className="space-y-3">
                {report.activities.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm">{getActivityLabel(activity.type)}</p>
                        <p className="text-xs text-gray-400">
                          {format(new Date(activity.time), 'HH:mm', { locale: id })}
                        </p>
                      </div>
                      <p className="text-sm text-gray-600">{activity.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-400 py-8">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>Belum ada aktivitas hari ini</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Date Selector */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-500" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2"
          />
        </div>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
        >
          Hari Ini
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeView} onValueChange={setActiveView}>
        <TabsList className="bg-white border border-gray-200 w-full justify-start overflow-x-auto">
          <TabsTrigger value="my-report">My Daily Report</TabsTrigger>
          {(isSuperAdmin() || isAdmin()) && (
            <TabsTrigger value="team-report">Team Activity</TabsTrigger>
          )}
          <TabsTrigger value="history">Riwayat</TabsTrigger>
        </TabsList>

        <TabsContent value="my-report" className="mt-4">
          {todayReport && renderReport(todayReport)}
        </TabsContent>

        {(isSuperAdmin() || isAdmin()) && (
          <TabsContent value="team-report" className="mt-4">
            <div className="space-y-4">
              {teamReports.length > 0 ? (
                teamReports.map(report => (
                  <Card key={report.userId} className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                            <span className="text-teal-700 font-medium">
                              {report.userName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <CardTitle className="text-lg">{report.userName}</CardTitle>
                            <p className="text-sm text-gray-500">
                              {report.activities.length} aktivitas
                            </p>
                          </div>
                        </div>
                        <Badge className={
                          report.summary.attendanceStatus === 'present' ? 'bg-emerald-100 text-emerald-700' :
                          report.summary.attendanceStatus === 'late' ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-700'
                        }>
                          {report.summary.attendanceStatus === 'present' ? 'Hadir' :
                           report.summary.attendanceStatus === 'late' ? 'Terlambat' : 'Belum Absen'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="text-center">
                          <p className="text-xl font-bold text-teal-700">{report.summary.tasksCreated}</p>
                          <p className="text-xs text-gray-500">Dibuat</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-bold text-emerald-700">{report.summary.tasksCompleted}</p>
                          <p className="text-xs text-gray-500">Selesai</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-bold text-blue-700">{report.summary.tasksInProgress}</p>
                          <p className="text-xs text-gray-500">Progress</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-bold text-red-700">{report.summary.tasksOverdue}</p>
                          <p className="text-xs text-gray-500">Overdue</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="text-center text-gray-400 py-8">
                  <User className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>Belum ada data tim untuk tanggal ini</p>
                </div>
              )}
            </div>
          </TabsContent>
        )}

        <TabsContent value="history" className="mt-4">
          <div className="space-y-3">
            {myReports.map(report => (
              <Card key={report.date} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        {format(new Date(report.date), 'EEEE, dd MMMM yyyy', { locale: id })}
                      </p>
                      <p className="text-sm text-gray-500">
                        {report.activities.length} aktivitas • {report.summary.tasksCompleted} task selesai
                      </p>
                    </div>
                    <Badge className={
                      report.summary.attendanceStatus === 'present' ? 'bg-emerald-100 text-emerald-700' :
                      report.summary.attendanceStatus === 'late' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-700'
                    }>
                      {report.summary.attendanceStatus === 'present' ? 'Hadir' :
                       report.summary.attendanceStatus === 'late' ? 'Terlambat' : 'Belum Absen'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
            {myReports.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>Belum ada riwayat daily report</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DailyReportTab;
