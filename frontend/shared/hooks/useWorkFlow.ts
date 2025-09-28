import { useQuery } from "@tanstack/react-query";
import {
  getWorkflowByChatId,
  getWorkflowRevisions,
  getWorkflowRevision,
  getWorkflowEditorView,
  getWorkflowDiff,
  buildWorkflow,
} from "@/shared/api/workflowApi";
import type { WorkflowResponse } from "../api/types";

export const useWorkflowByChatId = (chatId?: string | null, enabled = true) =>
  useQuery<WorkflowResponse | undefined>({
    queryKey: ["workflow", chatId],
    queryFn: () => {
      if (!chatId) return Promise.resolve(undefined);
      return getWorkflowByChatId(chatId);
    },

    enabled: enabled && !!chatId,
  });

export const useWorkflowRevisions = (workflowId: string, chatId?: string, enabled = true) =>
  useQuery({
    queryKey: ["workflow-revisions", workflowId, chatId],
    queryFn: () => getWorkflowRevisions(workflowId),
    enabled: enabled && !!workflowId,
  });

export const useWorkflowRevision = (workflowId?: string, version?: number, enabled = true) =>
  useQuery({
    queryKey: ["workflow-revision", workflowId, version],
    queryFn: () => {
      if (version === undefined || workflowId === undefined) return Promise.resolve(undefined);
      return getWorkflowRevision(workflowId, version);
    },
    enabled: enabled && version !== undefined && version !== 0, // 👈 блокируем вызов, если id "0",
  });

export const useWorkflowDiff = (workflowId?: string, fromVersion?: number, toVersion?: number, enabled = true) =>
  useQuery({
    queryKey: ["workflow-diff", workflowId, fromVersion, toVersion],
    queryFn: () => {
      if (fromVersion === undefined || toVersion === undefined || workflowId === undefined) {
        return Promise.resolve(undefined);
      }
      return getWorkflowDiff(workflowId, fromVersion, toVersion);
    },
    enabled: enabled && fromVersion !== undefined && toVersion !== undefined && fromVersion !== 0 && toVersion !== 0,
  });

export const useEditorView = (workflowId: string, highlightDiff = false, enabled = true) =>
  useQuery({
    queryKey: ["editor-view", workflowId, highlightDiff],
    queryFn: () => getWorkflowEditorView(workflowId, highlightDiff),
    enabled,
  });

// GET /v1/workflows/{workflow_id}/build?version={optional}
export const useBuildWorkflow = (workflowId?: string, version?: number, enabled = true) =>
  useQuery({
    queryKey: ["workflow-build", workflowId, version],
    queryFn: () => {
      if (!workflowId) return Promise.resolve(undefined);
      return buildWorkflow(workflowId, version);
    },
    enabled: enabled && !!workflowId,
  });
