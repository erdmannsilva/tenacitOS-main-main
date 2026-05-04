"use client";

import { useState, useEffect, useRef } from "react";
import { Kanban, Plus, MoreHorizontal, Bot, Calendar, Clock, Trash2, X, Users } from "lucide-react";
import { format } from "date-fns";

type Status = "TODO" | "IN_PROGRESS" | "DONE";

interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  assignees: string[]; // agent IDs
  createdAt: string;
}

interface Agent {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

const COLUMNS: { id: Status; label: string; color: string }[] = [
  { id: "TODO", label: "A Fazer", color: "var(--text-secondary)" },
  { id: "IN_PROGRESS", label: "Em Progresso", color: "var(--accent)" },
  { id: "DONE", label: "Concluído", color: "var(--success)" },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskStatus, setNewTaskStatus] = useState<Status>("TODO");
  const [newTaskAssignees, setNewTaskAssignees] = useState<string[]>([]);

  // Drag state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  // Initialize data
  useEffect(() => {
    // Load local tasks
    const saved = localStorage.getItem("tenacitos-tasks");
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse local tasks");
      }
    } else {
      // Default sample tasks
      setTasks([
        {
          id: "task-1",
          title: "Setup Traefik Routing",
          description: "Configure the reverse proxy for clawdbot agents",
          status: "IN_PROGRESS",
          assignees: [],
          createdAt: new Date().toISOString()
        },
        {
          id: "task-2",
          title: "Review Server Metrics",
          description: "Check CPU and Memory spikes on Swarm",
          status: "TODO",
          assignees: [],
          createdAt: new Date().toISOString()
        }
      ]);
    }

    // Fetch Agents
    fetchAgents();
  }, []);

  // Save tasks on change
  useEffect(() => {
    if (!loading) {
      localStorage.setItem("tenacitos-tasks", JSON.stringify(tasks));
    }
  }, [tasks, loading]);

  const fetchAgents = async () => {
    try {
      const res = await fetch("/api/agents");
      const data = await res.json();
      setAgents(data.agents || []);
    } catch (error) {
      console.error("Error fetching agents:", error);
    } finally {
      setLoading(false);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedTaskId(id);
    e.dataTransfer.effectAllowed = "move";
    // Slightly delay hiding to allow the drag ghost image to capture the element
    setTimeout(() => {
      const el = document.getElementById(`task-${id}`);
      if (el) el.style.opacity = "0.5";
    }, 0);
  };

  const handleDragEnd = (e: React.DragEvent, id: string) => {
    setDraggedTaskId(null);
    const el = document.getElementById(`task-${id}`);
    if (el) el.style.opacity = "1";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, status: Status) => {
    e.preventDefault();
    if (!draggedTaskId) return;

    setTasks((prev) =>
      prev.map((t) => (t.id === draggedTaskId ? { ...t, status } : t))
    );
    setDraggedTaskId(null);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      description: newTaskDesc.trim(),
      status: newTaskStatus,
      assignees: newTaskAssignees,
      createdAt: new Date().toISOString()
    };

    setTasks(prev => [...prev, newTask]);
    setIsNewTaskModalOpen(false);
    setNewTaskTitle("");
    setNewTaskDesc("");
    setNewTaskAssignees([]);
  };

  const toggleAssignee = (agentId: string) => {
    setNewTaskAssignees(prev =>
      prev.includes(agentId)
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse" style={{ color: "var(--text-muted)" }}>Carregando quadro...</div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 flex flex-col h-full" style={{ minHeight: "calc(100vh - 120px)" }}>
      {/* Header */}
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3" style={{ fontFamily: "var(--font-heading)", color: "var(--text-primary)" }}>
            <Kanban className="w-8 h-8" />
            Quadro de Tarefas
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
            Organize o trabalho e atribua agentes clawdbot
          </p>
        </div>
        <button
          onClick={() => setIsNewTaskModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium text-sm"
          style={{ backgroundColor: "var(--accent)", color: "#fff" }}
        >
          <Plus className="w-4 h-4" />
          Nova Tarefa
        </button>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 flex gap-6 overflow-x-auto pb-4">
        {COLUMNS.map((column) => {
          const colTasks = tasks.filter((t) => t.status === column.id);

          return (
            <div
              key={column.id}
              className="flex-shrink-0 flex flex-col w-80 rounded-xl"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              {/* Column Header */}
              <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: column.color }}></div>
                  <h3 className="font-semibold" style={{ color: "var(--text-primary)" }}>{column.label}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "var(--card)", color: "var(--text-muted)" }}>
                    {colTasks.length}
                  </span>
                </div>
                <MoreHorizontal className="w-4 h-4 cursor-pointer" style={{ color: "var(--text-muted)" }} />
              </div>

              {/* Tasks List */}
              <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-3 min-h-[150px]">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    id={`task-${task.id}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onDragEnd={(e) => handleDragEnd(e, task.id)}
                    className="p-4 rounded-lg cursor-grab active:cursor-grabbing group transition-all"
                    style={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--accent)"}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border)"}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-sm leading-tight" style={{ color: "var(--text-primary)" }}>
                        {task.title}
                      </h4>
                      <button 
                        onClick={() => handleDeleteTask(task.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    </div>
                    
                    {task.description && (
                      <p className="text-xs mb-3 line-clamp-2" style={{ color: "var(--text-muted)" }}>
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-auto pt-2">
                      <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                        <Clock className="w-3.5 h-3.5" />
                        {format(new Date(task.createdAt), "MMM d")}
                      </div>
                      
                      {/* Assignees Avatars */}
                      <div className="flex -space-x-2">
                        {task.assignees.map((assigneeId) => {
                          const agent = agents.find(a => a.id === assigneeId);
                          if (!agent) return null;
                          return (
                            <div
                              key={assigneeId}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs border border-gray-800 cursor-pointer"
                              style={{ backgroundColor: agent.color }}
                              title={agent.name}
                            >
                              {agent.emoji}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
                
                {colTasks.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-6 text-center border-2 border-dashed rounded-lg" style={{ borderColor: "var(--border)" }}>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>Solte as tarefas aqui</p>
                  </div>
                )}
              </div>
              
              {/* Add Task Quick Button */}
              <div className="p-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  onClick={() => {
                    setNewTaskStatus(column.id);
                    setIsNewTaskModalOpen(true);
                  }}
                  className="w-full py-2 flex items-center justify-center gap-2 rounded-lg text-sm transition-colors"
                  style={{ color: "var(--text-secondary)", backgroundColor: "transparent" }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--card-hover)" }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent" }}
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Cartão
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      {isNewTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl overflow-hidden" style={{ backgroundColor: "var(--card)", border: "1px solid var(--border)" }}>
            <div className="p-4 flex justify-between items-center border-b" style={{ borderColor: "var(--border)" }}>
              <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>Criar Nova Tarefa</h2>
              <button onClick={() => setIsNewTaskModalOpen(false)} className="p-1 rounded-md transition-colors" style={{ color: "var(--text-muted)" }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateTask} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Título da Tarefa</label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 transition-all"
                  style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                  placeholder="Ex: Revisar limites da API..."
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Descrição (Opcional)</label>
                <textarea
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 transition-all min-h-[80px]"
                  style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                  placeholder="Detalhes da tarefa..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Status</label>
                  <select
                    value={newTaskStatus}
                    onChange={(e) => setNewTaskStatus(e.target.value as Status)}
                    className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 appearance-none"
                    style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                  >
                    {COLUMNS.map(col => (
                      <option key={col.id} value={col.id}>{col.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-2 flex items-center gap-2" style={{ color: "var(--text-secondary)" }}>
                  <Users className="w-4 h-4" />
                  Atribuir Agentes
                </label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 rounded-lg" style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}>
                  {agents.length === 0 && <p className="text-xs p-2" style={{ color: "var(--text-muted)" }}>Nenhum agente encontrado.</p>}
                  {agents.map(agent => {
                    const isSelected = newTaskAssignees.includes(agent.id);
                    return (
                      <button
                        type="button"
                        key={agent.id}
                        onClick={() => toggleAssignee(agent.id)}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors ${isSelected ? 'ring-1 ring-offset-1 ring-offset-[#0d1117]' : ''}`}
                        style={{ 
                          backgroundColor: isSelected ? agent.color + '30' : "var(--card)", 
                          border: `1px solid ${isSelected ? agent.color : "var(--border)"}`,
                          color: "var(--text-primary)"
                        }}
                      >
                        <span className="w-5 h-5 flex items-center justify-center rounded-sm" style={{ backgroundColor: agent.color }}>
                          {agent.emoji}
                        </span>
                        {agent.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 mt-6 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setIsNewTaskModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  style={{ color: "var(--text-secondary)", backgroundColor: "var(--surface)" }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Criar Tarefa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
