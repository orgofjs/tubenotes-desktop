'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import { Folder } from '@/types';
import { foldersAPI } from '@/lib/electronAPI';

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const router = useRouter();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState('root');
  const [totalNotes, setTotalNotes] = useState(0);

  const loadFolders = useCallback(async () => {
    const rootFolder: Folder = {
      id: 'root',
      name: 'Tüm Notlar',
      parentId: null,
      createdAt: new Date().toISOString(),
    };

    try {
      const data = await foldersAPI.getAll();
      const hasRoot = data.some((folder: Folder) => folder.id === 'root');
      setFolders(hasRoot ? data : [rootFolder, ...data]);
    } catch (error) {
      console.error('Failed to load folders:', error);
      setFolders([rootFolder]);
    }
  }, []);

  // Load folders on mount
  useEffect(() => {
    void loadFolders();
  }, [loadFolders]);

  // Listen for notes count updates
  useEffect(() => {
    const handleNotesUpdate = (e: CustomEvent) => {
      setTotalNotes(e.detail.count);
    };

    window.addEventListener('updateNotesCount', handleNotesUpdate as EventListener);
    return () => {
      window.removeEventListener('updateNotesCount', handleNotesUpdate as EventListener);
    };
  }, []);

  const handleAddFolder = async (name: string, parentId: string | null) => {
    try {
      await foldersAPI.create({ name, parentId });
      loadFolders();
    } catch (error) {
      console.error('Failed to create folder:', error);
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await foldersAPI.delete(folderId);
      loadFolders();
    } catch (error) {
      console.error('Failed to delete folder:', error);
    }
  };

  const dispatchOrNavigateHome = (eventName: string, detail: Record<string, string>) => {
    const currentPath = window.location.pathname;
    if (currentPath === '/' || currentPath === '/index.html') {
      window.dispatchEvent(new CustomEvent(eventName, { detail }));
      return;
    }

    sessionStorage.setItem('pendingSidebarAction', JSON.stringify({ eventName, detail }));
    if (window.electronAPI?.navigation) {
      void window.electronAPI.navigation.goto('/');
    } else {
      router.push('/');
    }
  };

  const handleCanvasSelect = (canvasId: string) => {
    dispatchOrNavigateHome('selectCanvas', { canvasId });
  };

  const handleFolderSelect = (folderId: string) => {
    setSelectedFolderId(folderId);
    dispatchOrNavigateHome('selectFolder', { folderId });
  };

  const handleQuickFilter = (filter: 'all' | 'important' | 'completed') => {
    dispatchOrNavigateHome('quickFilter', { filter });
  };

  const handleSearch = (query: string) => {
    dispatchOrNavigateHome('search', { query });
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar
        folders={folders}
        selectedFolderId={selectedFolderId}
        onFolderSelect={handleFolderSelect}
        onAddFolder={handleAddFolder}
        onDeleteFolder={handleDeleteFolder}
        totalNotes={totalNotes}
        onQuickFilter={handleQuickFilter}
        onSearch={handleSearch}
        onCanvasSelect={handleCanvasSelect}
      />
      {children}
    </div>
  );
}
