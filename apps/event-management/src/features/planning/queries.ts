import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  deleteBudgetItem,
  deleteTask,
  listBudget,
  listTasks,
  listTeam,
  saveBudgetItem,
  saveTask,
  type ListBudgetOutputType,
  type ListTasksOutputType,
  type ListTeamOutputType,
  type SaveBudgetItemInputType,
  type SaveTaskInputType,
} from 'zitejs/api';
import { roots } from '../../lib/queryKeys';
import { errorText } from '@project/shared/errors';

export type Task = ListTasksOutputType['tasks'][number];
export type Member = ListTeamOutputType['members'][number];
export type Budget = ListBudgetOutputType;
export type BudgetLine = Budget['items'][number];

export const planningKeys = {
  tasks: () => [...roots.tasks, 'list'] as const,
  team: () => [...roots.team, 'list'] as const,
  budget: () => [...roots.budget, 'list'] as const,
};

export function useTasks() {
  return useQuery({ queryKey: planningKeys.tasks(), queryFn: () => listTasks({}) });
}

export function useTeam() {
  return useQuery({ queryKey: planningKeys.team(), queryFn: () => listTeam({}), staleTime: 5 * 60_000 });
}

export function useBudget() {
  return useQuery({ queryKey: planningKeys.budget(), queryFn: () => listBudget({}) });
}

let tempSeq = 0;
export const isTempId = (id: string) => id.startsWith('temp-');

/**
 * Creates or patches a task. The list updates before the server answers, and
 * rolls back with a toast if the save fails.
 */
export function useSaveTask() {
  const qc = useQueryClient();
  const key = planningKeys.tasks();
  return useMutation({
    mutationFn: (input: SaveTaskInputType) => saveTask(input),
    onMutate: async input => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<ListTasksOutputType>(key);
      const tempId = input.id ? null : `temp-${++tempSeq}`;
      qc.setQueryData<ListTasksOutputType>(key, old => {
        if (!old) return old;
        if (input.id) {
          return {
            tasks: old.tasks.map(t =>
              t.id === input.id
                ? {
                    ...t,
                    ...(input.task !== undefined && { task: input.task }),
                    ...(input.status !== undefined && { status: input.status }),
                    ...(input.ownerId !== undefined && { ownerId: input.ownerId }),
                    ...(input.dueDate !== undefined && { dueDate: input.dueDate }),
                    ...(input.category !== undefined && { category: input.category }),
                    ...(input.priority !== undefined && { priority: input.priority }),
                    ...(input.notes !== undefined && { notes: input.notes }),
                  }
                : t,
            ),
          };
        }
        const draft: Task = {
          id: tempId!,
          task: input.task ?? '',
          status: input.status ?? 'To Do',
          ownerId: input.ownerId ?? null,
          dueDate: input.dueDate ?? null,
          category: input.category ?? null,
          priority: input.priority ?? null,
          notes: input.notes ?? '',
        };
        return { tasks: [...old.tasks, draft] };
      });
      return { previous, tempId };
    },
    onSuccess: (saved, _input, ctx) => {
      qc.setQueryData<ListTasksOutputType>(key, old =>
        old ? { tasks: old.tasks.map(t => (t.id === saved.id || (ctx?.tempId && t.id === ctx.tempId) ? saved : t)) } : old,
      );
    },
    onError: (e, _input, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
      toast.error(errorText(e));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: roots.tasks });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  const key = planningKeys.tasks();
  return useMutation({
    mutationFn: (id: string) => deleteTask({ id }),
    onMutate: async id => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<ListTasksOutputType>(key);
      qc.setQueryData<ListTasksOutputType>(key, old => (old ? { tasks: old.tasks.filter(t => t.id !== id) } : old));
      return { previous };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
      toast.error(errorText(e));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: roots.tasks });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}

export function useSaveBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveBudgetItemInputType) => saveBudgetItem(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roots.budget });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}

export function useDeleteBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBudgetItem({ id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roots.budget });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}
