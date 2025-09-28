import { create } from "zustand";

type WorkflowVersion = {
  version: number;
  title: string;
};

interface WorkflowState {
  currentVersion: WorkflowVersion | null;
  allVersions: WorkflowVersion[];
  setCurrentVersion: (v: WorkflowVersion) => void;
  setAllVersions: (v: WorkflowVersion[]) => void;
}

export const useWorkflowVersionStore = create<WorkflowState>((set) => ({
  currentVersion: null,
  allVersions: [],
  setCurrentVersion: (v) => set({ currentVersion: v }),
  setAllVersions: (v) => set({ allVersions: v }),
}));
