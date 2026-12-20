'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { KanbanTask, KanbanColumn as ColumnType } from '@/types';
import TaskCard from './TaskCard';
import { ListTodo, Plus } from 'lucide-react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Button } from '@/components/ui/button';

interface KanbanColumnProps {
  columnId: ColumnType;
  tasks: KanbanTask[];
  onAddTask: (status: ColumnType) => void;
  onEditTask: (task: KanbanTask) => void;
  onDeleteTask: (id: string) => void;
}

export default function KanbanColumn({
  columnId,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
}: KanbanColumnProps) {
  const { t } = useTranslation('common');
  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
  });

  const columnTitles: Record<ColumnType, string> = {
    'todo': t('columnTodo'),
    'in-progress': t('columnInProgress'),
    'on-hold': t('columnOnHold'),
    'done': t('columnDone'),
  };

  const columnColors: Record<ColumnType, string> = {
    'todo': 'var(--accent-blue)',
    'in-progress': 'var(--accent-tertiary)',
    'on-hold': 'var(--foreground-muted)',
    'done': 'var(--accent-secondary)',
  };

  return (
    <div
      ref={setNodeRef}
      className={`
        flex h-full min-w-60 max-w-96 flex-1 shrink-0 flex-col
        border-2 transition-all duration-200
        ${isOver 
          ? 'border-accent-primary bg-surface-hover' 
          : 'border-border-color bg-background'
        }
      `}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-border-color px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div
            className="h-2.5 w-2.5 shrink-0"
            style={{ backgroundColor: columnColors[columnId] }}
          />
          <h2 className="min-w-0 text-sm font-mono font-bold uppercase tracking-wider">
            {columnTitles[columnId]}
          </h2>
          <span className="shrink-0 border border-border-color bg-surface px-2 py-0.5 text-xs font-mono text-foreground-muted">
            {tasks.length}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={() => onAddTask(columnId)}
          aria-label={`${t('addTask')}: ${columnTitles[columnId]}`}
          title={t('addTask')}
          className="shrink-0 text-accent-primary hover:bg-surface-hover hover:text-foreground"
        >
          <Plus size={18} aria-hidden="true" />
        </Button>
      </div>

      {/* Tasks List */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          <AnimatePresence>
            {tasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-3 px-3 pb-6 pt-10 text-center"
              >
                <ListTodo
                  aria-hidden="true"
                  size={28}
                  strokeWidth={1.5}
                  className="text-foreground-muted"
                />
                <p className="text-sm font-mono font-semibold text-foreground">
                  {t('noTasksYet')}
                </p>
                <p className="max-w-48 text-xs font-mono leading-relaxed text-foreground-muted">
                  {t('dragTasksHere')}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onAddTask(columnId)}
                  className="mt-1 gap-2 font-mono text-xs uppercase tracking-wide text-accent-primary hover:bg-surface-hover hover:text-foreground"
                >
                  <Plus size={14} aria-hidden="true" />
                  {t('addTask')}
                </Button>
              </motion.div>
            ) : (
              tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEditTask}
                  onDelete={onDeleteTask}
                />
              ))
            )}
          </AnimatePresence>
        </SortableContext>
      </div>
    </div>
  );
}
