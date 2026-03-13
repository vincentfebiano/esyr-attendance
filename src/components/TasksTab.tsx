import { useState, useEffect } from 'react';
import { useAuthStore, useTaskStore, useEmployeeStore, type TaskData, type TaskStatus } from '@/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, 
  Calendar, 
  User, 
  CheckCircle2, 
  Loader2,
  ExternalLink,
  Search
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const STATUS_OPTIONS: { value: TaskStatus; label: string; color: string }[] = [
  { value: 'todo', label: 'To Do', color: 'bg-gray-100 text-gray-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-blue-100 text-blue-700' },
  { value: 'waiting_review', label: 'Waiting Review', color: 'bg-amber-100 text-amber-700' },
  { value: 'done', label: 'Done', color: 'bg-emerald-100 text-emerald-700' },
];

const PRIORITY_OPTIONS: { value: 'urgent' | 'normal' | 'low'; label: string; color: string }[] = [
  { value: 'urgent', label: 'Urgent', color: 'bg-red-100 text-red-700' },
  { value: 'normal', label: 'Normal', color: 'bg-blue-100 text-blue-700' },
  { value: 'low', label: 'Low', color: 'bg-gray-100 text-gray-700' },
];

export const TasksTab = () => {
  const { user } = useAuthStore();
  const { 
    createTask, 
    updateTaskStatus, 
    getMyTasks, 
    getTasksAssignedToMe,
    getTasksCreatedByMe,
    getUrgentTasks,
    getTaskStats,
    fetchTasks
  } = useTaskStore();
  const { getActiveEmployees } = useEmployeeStore();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeView, setActiveView] = useState('my-tasks');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'normal' as 'urgent' | 'normal' | 'low',
    deadline: '',
    documentLink: '',
    notes: '',
  });

  // Fetch tasks on mount
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const employees = getActiveEmployees();
  const myTasks = user ? getMyTasks(user.id) : [];
  const assignedToMe = user ? getTasksAssignedToMe(user.id) : [];
  const createdByMe = user ? getTasksCreatedByMe(user.id) : [];
  const urgentTasks = getUrgentTasks();
  const stats = user ? getTaskStats(user.id) : { total: 0, todo: 0, inProgress: 0, waitingReview: 0, done: 0, overdue: 0, urgent: 0 };

  const filteredTasks = (taskList: TaskData[]) => {
    if (!searchQuery) return taskList;
    return taskList.filter(t => 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setMessage(null);
    
    const result = await createTask({
      title: formData.title,
      description: formData.description,
      createdBy: user.id,
      assignedTo: formData.assignedTo || undefined,
      priority: formData.priority,
      deadline: formData.deadline || undefined,
      documentLink: formData.documentLink || undefined,
      notes: formData.notes || undefined,
    });
    
    setMessage({ 
      type: result.success ? 'success' : 'error', 
      text: result.message 
    });
    
    if (result.success) {
      setFormData({ 
        title: '', 
        description: '', 
        assignedTo: '', 
        priority: 'normal', 
        deadline: '', 
        documentLink: '', 
        notes: '' 
      });
      setTimeout(() => {
        setIsDialogOpen(false);
        setMessage(null);
      }, 1500);
    }
    
    setLoading(false);
  };

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    if (!user) return;
    await updateTaskStatus(taskId, newStatus, user.id);
    setMessage({ type: 'success', text: 'Status task diperbarui' });
    setTimeout(() => setMessage(null), 2000);
  };

  const openTaskDetail = (task: TaskData) => {
    setSelectedTask(task);
  };

  const getStatusBadge = (status: TaskStatus) => {
    const statusInfo = STATUS_OPTIONS.find(s => s.value === status);
    return <Badge className={statusInfo?.color || 'bg-gray-100'}>{statusInfo?.label || status}</Badge>;
  };

  const getPriorityBadge = (priority: 'urgent' | 'normal' | 'low') => {
    const priorityInfo = PRIORITY_OPTIONS.find(p => p.value === priority);
    return <Badge className={priorityInfo?.color || 'bg-gray-100'}>{priorityInfo?.label || priority}</Badge>;
  };

  const renderTaskList = (taskList: TaskData[]) => {
    const filtered = filteredTasks(taskList);
    
    if (filtered.length === 0) {
      return (
        <div className="text-center text-gray-400 py-8">
          <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <p>Tidak ada task</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {filtered.map(task => (
          <Card 
            key={task.id} 
            className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => openTaskDetail(task)}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {getPriorityBadge(task.priority)}
                    {getStatusBadge(task.status)}
                  </div>
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-500 line-clamp-2">{task.description}</p>
                  )}
                  
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                    {task.deadline && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Deadline: {format(new Date(task.deadline), 'dd MMM yyyy', { locale: id })}</span>
                      </div>
                    )}
                    {task.assignedToName && (
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>Assignee: {task.assignedToName}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {task.documentLink && (
                  <a 
                    href={task.documentLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-blue-600"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        <Card className="border-0 shadow-sm bg-gray-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-gray-700">{stats.total}</p>
            <p className="text-xs text-gray-500">Total</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-blue-700">{stats.todo}</p>
            <p className="text-xs text-blue-500">To Do</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-amber-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-amber-700">{stats.inProgress}</p>
            <p className="text-xs text-amber-500">In Progress</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-purple-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-purple-700">{stats.waitingReview}</p>
            <p className="text-xs text-purple-500">Review</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-emerald-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-emerald-700">{stats.done}</p>
            <p className="text-xs text-emerald-500">Done</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-red-50">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-red-700">{stats.overdue + stats.urgent}</p>
            <p className="text-xs text-red-500">Urgent/Overdue</p>
          </CardContent>
        </Card>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Cari task..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-teal-600 hover:bg-teal-700">
              <Plus className="w-4 h-4 mr-2" />
              Task Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Buat Task Baru</DialogTitle>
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
                <Label>Judul Task</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Desain Logo Client ABC"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Deskripsi</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Jelaskan detail task..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Assignee / PIC</Label>
                  <select
                    value={formData.assignedTo}
                    onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-gray-200"
                  >
                    <option value="">Pilih karyawan</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Prioritas</Label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'urgent' | 'normal' | 'low' })}
                    className="w-full h-10 px-3 rounded-md border border-gray-200"
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Link Dokumen (Opsional)</Label>
                <Input
                  value={formData.documentLink}
                  onChange={(e) => setFormData({ ...formData, documentLink: e.target.value })}
                  placeholder="https://docs.google.com/..."
                />
              </div>

              <div className="space-y-2">
                <Label>Catatan Tambahan (Opsional)</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Catatan internal..."
                  rows={2}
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
                    Menyimpan...
                  </>
                ) : (
                  'Buat Task'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Task Views */}
      <Tabs value={activeView} onValueChange={setActiveView}>
        <TabsList className="bg-white border border-gray-200 w-full justify-start overflow-x-auto">
          <TabsTrigger value="my-tasks">My Tasks ({myTasks.length})</TabsTrigger>
          <TabsTrigger value="assigned-to-me">Assigned to Me ({assignedToMe.length})</TabsTrigger>
          <TabsTrigger value="created-by-me">Created by Me ({createdByMe.length})</TabsTrigger>
          <TabsTrigger value="urgent" className="text-red-600">Urgent ({urgentTasks.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="my-tasks" className="mt-4">
          {renderTaskList(myTasks)}
        </TabsContent>

        <TabsContent value="assigned-to-me" className="mt-4">
          {renderTaskList(assignedToMe)}
        </TabsContent>

        <TabsContent value="created-by-me" className="mt-4">
          {renderTaskList(createdByMe)}
        </TabsContent>

        <TabsContent value="urgent" className="mt-4">
          {renderTaskList(urgentTasks)}
        </TabsContent>
      </Tabs>

      {/* Task Detail Dialog */}
      <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedTask && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  {getPriorityBadge(selectedTask.priority)}
                  {getStatusBadge(selectedTask.status)}
                </div>
                <DialogTitle>{selectedTask.title}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                {selectedTask.description && (
                  <div>
                    <Label className="text-xs text-gray-500">Deskripsi</Label>
                    <p className="text-sm mt-1">{selectedTask.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Dibuat Oleh</Label>
                    <p className="text-sm font-medium">{selectedTask.createdByName}</p>
                  </div>
                  {selectedTask.assignedToName && (
                    <div>
                      <Label className="text-xs text-gray-500">Assignee</Label>
                      <p className="text-sm font-medium">{selectedTask.assignedToName}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {selectedTask.deadline && (
                    <div>
                      <Label className="text-xs text-gray-500">Deadline</Label>
                      <p className="text-sm font-medium">
                        {format(new Date(selectedTask.deadline), 'dd MMM yyyy', { locale: id })}
                      </p>
                    </div>
                  )}
                  <div>
                    <Label className="text-xs text-gray-500">Dibuat</Label>
                    <p className="text-sm font-medium">
                      {format(new Date(selectedTask.createdAt), 'dd MMM yyyy', { locale: id })}
                    </p>
                  </div>
                </div>

                {selectedTask.documentLink && (
                  <div>
                    <Label className="text-xs text-gray-500">Link Dokumen</Label>
                    <a 
                      href={selectedTask.documentLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Buka Dokumen
                    </a>
                  </div>
                )}

                {selectedTask.notes && (
                  <div>
                    <Label className="text-xs text-gray-500">Catatan</Label>
                    <p className="text-sm mt-1 bg-gray-50 p-2 rounded">{selectedTask.notes}</p>
                  </div>
                )}

                {/* Status Update */}
                {user && (
                  <div>
                    <Label className="text-xs text-gray-500 mb-2">Update Status</Label>
                    <div className="flex flex-wrap gap-2">
                      {STATUS_OPTIONS.map(status => (
                        <Button
                          key={status.value}
                          size="sm"
                          variant={selectedTask.status === status.value ? 'default' : 'outline'}
                          className={selectedTask.status === status.value ? 'bg-teal-600' : ''}
                          onClick={() => handleStatusChange(selectedTask.id, status.value)}
                        >
                          {status.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TasksTab;
