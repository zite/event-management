import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteBudgetItem } from '../../functions/deleteBudgetItem.functions';
import { deleteTask } from '../../functions/deleteTask.functions';
import { listBudget, type ListBudgetOutputType } from '../../functions/listBudget.functions';
import { listTasks, type ListTasksOutputType } from '../../functions/listTasks.functions';
import { listTeam, type ListTeamOutputType } from '../../functions/listTeam.functions';
import { saveBudgetItem, type SaveBudgetItemInputType } from '../../functions/saveBudgetItem.functions';
import { saveTask, type SaveTaskInputType } from '../../functions/saveTask.functions';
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

export const tasksQuery = queryOptions({ queryKey: planningKeys.tasks(), queryFn: () => listTasks({ data: {} }) });
export const teamQuery = queryOptions({ queryKey: planningKeys.team(), queryFn: () => listTeam({ data: {} }), staleTime: 5 * 60_000 });
export const budgetQuery = queryOptions({ queryKey: planningKeys.budget(), queryFn: () => listBudget({ data: {} }) });

export function useTasks() {
  return useQuery(tasksQuery);
}

export function useTeam() {
  return useQuery(teamQuery);
}

export function useBudget() {
  return useQuery(budgetQuery);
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
    mutationFn: (input: SaveTaskInputType) => saveTask({ data: input ?? {} }),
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
    mutationFn: (id: string) => deleteTask({ data: { id } }),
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
    mutationFn: (input: SaveBudgetItemInputType) => saveBudgetItem({ data: input ?? {} }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roots.budget });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}

export function useDeleteBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBudgetItem({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roots.budget });
      qc.invalidateQueries({ queryKey: roots.overview });
    },
  });
}
