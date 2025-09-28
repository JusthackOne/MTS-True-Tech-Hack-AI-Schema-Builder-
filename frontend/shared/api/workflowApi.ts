import { api } from "@/shared/api/axios";
import type { WorkflowResponse } from "./types";

export const getWorkflowByChatId = async (chatId: string): Promise<WorkflowResponse> => {
  const res = await api.get<WorkflowResponse>(`workflow/v1/chats/${chatId}/workflow`);
  return res.data;
};

export const getWorkflowRevisions = async (workflowId: string) => {
  const res = await api.get(`workflow/v1/workflows/${workflowId}/revisions`);
  return res.data;
};

export const getWorkflowRevision = async (workflowId: string, version: number) => {
  const res = await api.get(`workflow/v1/workflows/${workflowId}/revisions/${version}`);
  return res.data;
};

export const getWorkflowEditorView = async (workflowId: string, highlightDiff = false) => {
  const res = await api.get(`workflow/v1/workflows/${workflowId}/editor-view`, {
    params: { highlightDiff },
  });
  return res.data;
};

export const getWorkflowDiff = async (workflowId: string, fromVersion: number, toVersion: number) => {
  const res = await api.get(`workflow/v1/workflows/${workflowId}/diff`, {
    params: { from_version: fromVersion, to_version: toVersion },
  });
  return res.data;
};

// GET /v1/workflows/{workflow_id}/build?version={optional}
export const buildWorkflow = async (workflowId: string, version?: number) => {
  const res = await api.get(`workflow/v1/workflows/${workflowId}/build`, {
    params: version ? { version } : undefined,
  });
  return res.data;
};
