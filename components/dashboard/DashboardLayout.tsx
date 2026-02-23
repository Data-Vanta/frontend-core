"use client";

import { useState, useEffect, createContext, useContext } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

// Types
interface Dataset {
  id: string;
  name: string;
  // Datalakehouse fields
  projectId?: string;
  tableName?: string;
  source?: 'lakehouse' | 'user-auth';
}

interface User {
  id: string;
  name?: string;
  email: string;
  role?: string;
}

interface DashboardContextType {
  currentDataset: Dataset | null;
  setCurrentDataset: (dataset: Dataset | null) => void;
  user: User | null;
  refreshUser: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType>({
  currentDataset: null,
  setCurrentDataset: () => { },
  user: null,
  refreshUser: async () => { },
});

export const useDashboard = () => useContext(DashboardContext);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [currentDataset, setCurrentDataset] = useState<Dataset | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("authToken") || "";
      if (!token) return;

      const res = await fetch(`${apiUrl}/auth/me`, {
        headers: { "x-auth-token": token }
      });

      if (res.ok) {
        const json = await res.json();
        setUser(json.data?.user || null);
      }
    } catch (error) {
      console.error("Error fetching user:", error);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return (
    <DashboardContext.Provider value={{ currentDataset, setCurrentDataset, user, refreshUser: fetchUser }}>
      <div
        className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex"
        style={{ fontFamily: "var(--font-body)" }}
      >
        {/* Fixed Sidebar */}
        <Sidebar user={user} />

        {/* Main Content Area */}
        <main className="flex-1 ml-[260px] flex flex-col min-h-screen relative">
          <Header
            currentDataset={currentDataset}
            onDatasetChange={setCurrentDataset}
          />

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </main>
      </div>
    </DashboardContext.Provider>
  );
}
