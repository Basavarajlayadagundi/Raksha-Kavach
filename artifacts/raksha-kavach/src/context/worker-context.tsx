import { createContext, useContext, useState, useEffect } from "react";

interface WorkerContextType {
  activeWorkerId: number | null;
  setActiveWorkerId: (id: number | null) => void;
}

const WorkerContext = createContext<WorkerContextType>({
  activeWorkerId: null,
  setActiveWorkerId: () => {},
});

export function WorkerProvider({ children }: { children: React.ReactNode }) {
  const [activeWorkerId, setActiveWorkerIdState] = useState<number | null>(() => {
    const saved = localStorage.getItem("rk-active-worker");
    return saved ? parseInt(saved, 10) : null;
  });

  function setActiveWorkerId(id: number | null) {
    setActiveWorkerIdState(id);
    if (id === null) {
      localStorage.removeItem("rk-active-worker");
    } else {
      localStorage.setItem("rk-active-worker", String(id));
    }
  }

  return (
    <WorkerContext.Provider value={{ activeWorkerId, setActiveWorkerId }}>
      {children}
    </WorkerContext.Provider>
  );
}

export function useWorker() {
  return useContext(WorkerContext);
}
