import { useState, useEffect } from 'react';
import { useLeaveStore, useOutsideOfficeStore, useEmployeeStore, type LeaveRequestData, type OutsideOfficeRequestData } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  MapPin
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, getDay, addMonths, subMonths } from 'date-fns';
import { id } from 'date-fns/locale';

export const CalendarView = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const { getAllLeaves } = useLeaveStore();
  const { getAllRequests } = useOutsideOfficeStore();
  const { getActiveEmployees } = useEmployeeStore();
  
  // Async data states
  const [leaves, setLeaves] = useState<LeaveRequestData[]>([]);
  const [outsideRequests, setOutsideRequests] = useState<OutsideOfficeRequestData[]>([]);
  
  // Fetch async data on mount
  useEffect(() => {
    const fetchData = async () => {
      const [leavesData, outsideData] = await Promise.all([
        getAllLeaves(),
        getAllRequests(),
      ]);
      setLeaves(leavesData);
      setOutsideRequests(outsideData);
    };
    fetchData();
  }, [getAllLeaves, getAllRequests]);
  
  const employees = getActiveEmployees();

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Get day of week for first day (0 = Sunday, 1 = Monday, etc)
  const startDay = getDay(monthStart);
  
  // Adjust for Monday start
  const emptyDays = startDay === 0 ? 6 : startDay - 1;

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    
    const dayLeaves = leaves.filter((leave: LeaveRequestData) => 
      dateStr >= leave.startDate && dateStr <= leave.endDate
    );
    
    const dayOutside = outsideRequests.filter((req: OutsideOfficeRequestData) => 
      req.date === dateStr && req.status === 'approved'
    );
    
    return { leaves: dayLeaves, outside: dayOutside };
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : null;

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold">
            {format(currentDate, 'MMMM yyyy', { locale: id })}
          </h2>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date())}
            >
              Hari Ini
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(addMonths(currentDate, 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>Cuti</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500" />
            <span>Outside Office</span>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Calendar Grid */}
        <Card className="border-0 shadow-sm md:col-span-2">
          <CardContent className="p-4">
            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(day => (
                <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells for days before month starts */}
              {Array.from({ length: emptyDays }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              
              {days.map(day => {
                const { leaves: dayLeaves, outside: dayOutside } = getEventsForDate(day);
                const hasEvents = dayLeaves.length > 0 || dayOutside.length > 0;
                const isSelected = selectedDate && format(day, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={`
                      aspect-square p-2 rounded-lg border text-left relative transition-all
                      ${isToday(day) ? 'border-teal-500 bg-teal-50' : 'border-gray-100 hover:border-gray-200'}
                      ${isSelected ? 'ring-2 ring-teal-500' : ''}
                      ${!isSameMonth(day, currentDate) ? 'opacity-50' : ''}
                    `}
                  >
                    <span className={`text-sm ${isToday(day) ? 'font-bold text-teal-700' : 'text-gray-700'}`}>
                      {format(day, 'd')}
                    </span>
                    
                    {hasEvents && (
                      <div className="flex gap-0.5 mt-1">
                        {dayLeaves.length > 0 && (
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                        )}
                        {dayOutside.length > 0 && (
                          <div className="w-2 h-2 rounded-full bg-purple-500" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Events Panel */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">
              {selectedDate ? (
                format(selectedDate, 'EEEE, dd MMMM yyyy', { locale: id })
              ) : (
                'Pilih Tanggal'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDate && selectedDateEvents ? (
              <div className="space-y-3">
                {/* Leaves */}
                {selectedDateEvents.leaves.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      Cuti/Izin ({selectedDateEvents.leaves.length})
                    </h4>
                    <div className="space-y-2">
                      {selectedDateEvents.leaves.map((leave: LeaveRequestData) => (
                        <div key={leave.id} className="p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-full bg-blue-200 flex items-center justify-center">
                              <span className="text-xs text-blue-700">{leave.userName.charAt(0)}</span>
                            </div>
                            <span className="font-medium text-sm">{leave.userName}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{leave.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Outside Office */}
                {selectedDateEvents.outside.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-purple-500" />
                      Outside Office ({selectedDateEvents.outside.length})
                    </h4>
                    <div className="space-y-2">
                      {selectedDateEvents.outside.map((req: OutsideOfficeRequestData) => (
                        <div key={req.id} className="p-3 bg-purple-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-purple-600" />
                            <span className="font-medium text-sm">{req.userName}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{req.location}</p>
                          <p className="text-xs text-gray-400">{req.purpose}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedDateEvents.leaves.length === 0 && selectedDateEvents.outside.length === 0 && (
                  <div className="text-center text-gray-400 py-8">
                    <CalendarIcon className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p>Tidak ada kegiatan</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-400 py-8">
                <CalendarIcon className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>Klik tanggal untuk melihat detail</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-600 mb-1">Total Cuti Bulan Ini</p>
            <p className="text-2xl font-bold text-blue-700">
              {leaves.filter((l: LeaveRequestData) => {
                const leaveMonth = new Date(l.startDate).getMonth();
                return leaveMonth === currentDate.getMonth();
              }).length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-purple-50">
          <CardContent className="p-4">
            <p className="text-xs text-purple-600 mb-1">Outside Office Bulan Ini</p>
            <p className="text-2xl font-bold text-purple-700">
              {outsideRequests.filter((o: OutsideOfficeRequestData) => {
                const reqMonth = new Date(o.date).getMonth();
                return reqMonth === currentDate.getMonth() && o.status === 'approved';
              }).length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-600 mb-1">Karyawan Aktif</p>
            <p className="text-2xl font-bold text-emerald-700">{employees.length}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CalendarView;
