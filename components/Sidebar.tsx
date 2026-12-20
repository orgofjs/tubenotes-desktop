'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Search, Folder, FolderPlus, ChevronRight, ChevronDown, Star, Clock, Trash2, Grid3x3, Plus, Edit2, Settings, Menu, X, Kanban } from 'lucide-react';
import { Folder as FolderType } from '@/types';
import SettingsModal from './SettingsModal';
import { canvasAPI } from '@/lib/electronAPI';
import { useRouter, usePathname } from 'next/navigation';

interface Canvas {
  id: string;
  name: string;
  folderId: string | null;
  data: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SidebarProps {
  folders: FolderType[];
  selectedFolderId: string;
  onFolderSelect: (folderId: string) => void;
  onAddFolder: (name: string, parentId: string | null) => void;
  onDeleteFolder: (folderId: string) => void;
  totalNotes: number;
  onQuickFilter: (filter: 'all' | 'important' | 'completed') => void;
  onSearch: (query: string) => void;
  onCanvasSelect?: (canvasId: string) => void;
}

export default function Sidebar({
  folders,
  selectedFolderId,
  onFolderSelect,
  onAddFolder,
  onDeleteFolder,
  totalNotes,
  onQuickFilter,
  onSearch,
  onCanvasSelect,
}: SidebarProps) {
  const { t } = useTranslation('common');
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root']));
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderParentId, setNewFolderParentId] = useState<string | null>(null);

  const [canvases, setCanvases] = useState<Canvas[]>([]);
  const [isAddingCanvas, setIsAddingCanvas] = useState(false);
  const [newCanvasName, setNewCanvasName] = useState('');
  const [editingCanvasId, setEditingCanvasId] = useState<string | null>(null);
  const [editingCanvasName, setEditingCanvasName] = useState('');
  const [selectedCanvasId, setSelectedCanvasId] = useState<string | null>(null);

  // Global active selection state
  type SelectionType = 'folder' | 'canvas' | 'quickAction';
  const [activeSelection, setActiveSelection] = useState<{
    type: SelectionType;
    id: string;
  } | null>(null);

  // Collapsible sidebar state
  const [isCollapsed, setIsCollapsed] = useState(false);
  const desktopCollapsed = useRef(isCollapsed);
  const isMobileViewport = useRef(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const savedSelection = localStorage.getItem('sidebarActiveSelection');
      if (savedSelection) {
        try {
          setActiveSelection(JSON.parse(savedSelection) as {
            type: SelectionType;
            id: string;
          });
        } catch {
          setActiveSelection({ type: 'folder', id: selectedFolderId });
        }
      } else {
        setActiveSelection({ type: 'folder', id: selectedFolderId });
      }

      const storedCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
      desktopCollapsed.current = storedCollapsed;
      setIsCollapsed(window.matchMedia('(max-width: 767px)').matches || storedCollapsed);
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedFolderId]);

  // Settings modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Save collapse state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && !isMobileViewport.current) {
      localStorage.setItem('sidebarCollapsed', isCollapsed.toString());
    }
  }, [isCollapsed]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const syncSidebarWithViewport = () => {
      setIsCollapsed((current) => {
        if (mediaQuery.matches && !isMobileViewport.current) {
          desktopCollapsed.current = current;
          isMobileViewport.current = true;
          return true;
        }
        if (!mediaQuery.matches && isMobileViewport.current) {
          isMobileViewport.current = false;
          return desktopCollapsed.current;
        }
        return current;
      });
    };

    syncSidebarWithViewport();
    mediaQuery.addEventListener('change', syncSidebarWithViewport);
    return () => mediaQuery.removeEventListener('change', syncSidebarWithViewport);
  }, []);

  // Save active selection to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && activeSelection) {
      localStorage.setItem('sidebarActiveSelection', JSON.stringify(activeSelection));
    }
  }, [activeSelection]);

  const loadCanvases = async () => {
    try {
      const loadedCanvases = await canvasAPI.getAll();
      setCanvases(loadedCanvases);
    } catch (error) {
      console.error('Failed to load canvases:', error);
    }
  };

  // Load canvases on mount
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void loadCanvases();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleFolder = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  const handleAddFolder = () => {
    if (newFolderName.trim()) {
      onAddFolder(newFolderName.trim(), newFolderParentId);
      setNewFolderName('');
      setIsAddingFolder(false);
      setNewFolderParentId(null);
    }
  };

  const handleAddCanvas = async () => {
    if (newCanvasName.trim()) {
      try {
        await canvasAPI.create({
          name: newCanvasName.trim(),
          folderId: selectedFolderId === 'root' ? null : selectedFolderId,
          data: JSON.stringify({ nodes: [], edges: [] }),
        });
        
        setNewCanvasName('');
        setIsAddingCanvas(false);
        loadCanvases();
      } catch (error) {
        console.error('Failed to create canvas:', error);
      }
    }
  };

  const handleRenameCanvas = async (canvasId: string) => {
    if (editingCanvasName.trim()) {
      try {
        await canvasAPI.update(canvasId, { name: editingCanvasName.trim() });
        
        setEditingCanvasId(null);
        setEditingCanvasName('');
        loadCanvases();
      } catch (error) {
        console.error('Failed to rename canvas:', error);
      }
    }
  };

  const handleDeleteCanvas = async (canvasId: string) => {
    try {
      await canvasAPI.delete(canvasId);
      
      if (selectedCanvasId === canvasId) {
        setSelectedCanvasId(null);
      }
      loadCanvases();
    } catch (error) {
      console.error('Failed to delete canvas:', error);
    }
  };

  const handleCanvasClick = (canvasId: string) => {
    setSelectedCanvasId(canvasId);
    setActiveSelection({ type: 'canvas', id: canvasId });
    if (onCanvasSelect) {
      onCanvasSelect(canvasId);
    }
  };

  const renderFolderTree = (parentId: string | null, depth: number = 0) => {
    const childFolders = folders.filter((f) => f.parentId === parentId);

    return childFolders.map((folder, index) => {
      const isExpanded = expandedFolders.has(folder.id);
      const isSelected = selectedFolderId === folder.id;
      const hasChildren = folders.some((f) => f.parentId === folder.id);

      return (
        <motion.div
          key={folder.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          className="group"
        >
          <div
            className={`
              flex items-center ${isCollapsed ? 'justify-center px-2 py-4' : 'gap-2 rounded-md px-3 py-2'} cursor-pointer
              transition-all duration-200
              ${activeSelection?.type === 'folder' && activeSelection?.id === folder.id
                ? 'bg-accent-primary text-background'
                : 'hover:bg-surface-hover text-foreground-muted'
              }
              border-l-3 ${activeSelection?.type === 'folder' && activeSelection?.id === folder.id ? 'border-accent-secondary' : 'border-transparent'}
            `}
            style={{ paddingLeft: isCollapsed ? undefined : `${depth * 20 + 12}px` }}
            onClick={() => {
              onFolderSelect(folder.id);
              setActiveSelection({ type: 'folder', id: folder.id });
            }}
            title={isCollapsed ? folder.name : undefined}
          >
            {!isCollapsed && hasChildren && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFolder(folder.id);
                }}
                className="hover:text-accent-secondary transition-colors"
              >
                {isExpanded ? (
                  <ChevronDown size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </button>
            )}
            {!isCollapsed && !hasChildren && <div className="w-4" />}
            
            <Folder size={isCollapsed ? 22 : 16} />
            {!isCollapsed && (
              <>
                <span className="flex-1 text-sm font-mono truncate">
                  {folder.name}
                </span>

                {folder.id !== 'root' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFolder(folder.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:text-accent-primary transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </>
            )}
          </div>

          {!isCollapsed && isExpanded && hasChildren && renderFolderTree(folder.id, depth + 1)}
        </motion.div>
      );
    });
  };

  return (
    <>
      <motion.aside
        initial={{ x: -300 }}
        animate={{ 
          x: 0
        }}
        transition={{ type: "spring", damping: 20, stiffness: 150 }}
        className="h-screen bg-surface theme-border flex flex-col sidebar-transition"
        style={{
          width: isCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
          borderRightWidth: 'var(--border-width)',
          borderLeftWidth: '0',
          borderTopWidth: '0',
          borderBottomWidth: '0',
          borderColor: 'var(--border)',
          borderStyle: 'solid'
        }}
      >
        {/* Header */}
        <div className="theme-border"
          style={{
            borderBottomWidth: 'var(--border-width)',
            borderColor: 'var(--border)',
            borderStyle: 'solid',
            borderLeft: '0',
            borderRight: '0',
            borderTop: '0'
          }}
        >
          <AnimatePresence mode="wait">
            {!isCollapsed ? (
              <motion.div
                key="expanded"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b-2 border-border-color px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center border-2 border-accent-primary bg-accent-primary text-sm font-black text-background">
                      TN
                    </div>
                    <div className="min-w-0">
                      <h1 className="truncate text-display text-lg text-foreground">
                        {t('tubeNotes')}
                      </h1>
                      <p className="mt-0.5 truncate text-[10px] text-foreground-muted font-mono uppercase tracking-wider">
                        {t('visualVideoKnowledgeBase')}
                      </p>
                    </div>
                  </div>
                  {/* Hamburger Menu Button - Expanded */}
                  <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="size-9 shrink-0 flex items-center justify-center border border-transparent text-foreground-muted hover:border-border-color hover:bg-surface-hover hover:text-accent-primary transition-colors"
                    title={t('collapseSidebar')}
                  >
                    <Menu size={24} />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="collapsed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-2 py-3 flex justify-center"
              >
                {/* Hamburger Menu Button - Collapsed */}
                <button
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  className="size-10 flex items-center justify-center border border-transparent text-foreground-muted hover:border-border-color hover:bg-surface-hover hover:text-accent-primary transition-colors"
                  title={t('expandSidebar')}
                >
                  <Menu size={28} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Content - Scrollable Container */}
        <div className="flex-1 overflow-y-auto">
          {/* Search - Only visible when expanded */}
          <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="px-4 py-3"
            >
              <div className="relative">
                <Search
                  aria-hidden="true"
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted"
                />
                <input
                  type="text"
                  placeholder={t('searchNotes')}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    onSearch(e.target.value);
                  }}
                  className="
                    w-full pl-9 pr-3 py-2.5
                    bg-background
                    border border-border-color
                    text-xs font-mono
                    focus:border-accent-primary focus:ring-1 focus:ring-accent-primary/30 focus:outline-none
                    transition-colors
                    placeholder:text-foreground-muted
                  "
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Actions */}
        <div className={`${isCollapsed ? 'px-2 py-3' : 'px-4 py-3'} ${isCollapsed ? 'space-y-2' : 'space-y-1'} border-b border-border-color`}>
          <QuickActionButton
            icon={<Star size={isCollapsed ? 22 : 16} />}
            label={t('important')}
            onClick={() => {
              onQuickFilter('important');
              setActiveSelection({ type: 'quickAction', id: 'important' });
            }}
            isCollapsed={isCollapsed}
            tooltip={t('important')}
            isActive={activeSelection?.type === 'quickAction' && activeSelection?.id === 'important'}
          />
          <QuickActionButton
            icon={<Clock size={isCollapsed ? 22 : 16} />}
            label={t('completed')}
            onClick={() => {
              onQuickFilter('completed');
              setActiveSelection({ type: 'quickAction', id: 'completed' });
            }}
            isCollapsed={isCollapsed}
            tooltip={t('completed')}
            isActive={activeSelection?.type === 'quickAction' && activeSelection?.id === 'completed'}
          />
        </div>

        {/* Folders */}
        <div className={`${isCollapsed ? 'px-2 py-3' : 'px-4 py-3'}`}>
          <div className={`flex items-center ${isCollapsed ? 'justify-center mb-2' : 'justify-between mb-2'}`}>
            {!isCollapsed && (
              <h2 className="text-xs font-mono text-foreground-muted uppercase">
                {t('folders')}
              </h2>
            )}
            <button
              onClick={() => setIsAddingFolder(true)}
              className="text-accent-secondary hover:text-accent-primary transition-colors"
              title={t('addFolder')}
            >
              <FolderPlus size={isCollapsed ? 22 : 16} />
            </button>
          </div>

          {isAddingFolder && !isCollapsed && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-3 p-2 bg-background border-2 border-accent-primary"
            >
              <input
                type="text"
                placeholder={t('folderNamePlaceholder')}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddFolder();
                  if (e.key === 'Escape') {
                    setIsAddingFolder(false);
                    setNewFolderName('');
                  }
                }}
                autoFocus
                className="w-full bg-transparent text-sm font-mono focus:outline-none"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleAddFolder}
                  className="flex-1 py-1 bg-accent-primary text-background text-xs font-mono hover:bg-accent-secondary transition-colors"
                >
                  {t('add')}
                </button>
                <button
                  onClick={() => {
                    setIsAddingFolder(false);
                    setNewFolderName('');
                  }}
                  className="flex-1 py-1 border-2 border-border-color text-xs font-mono hover:border-accent-primary transition-colors"
                >
                  {t('cancel')}
                </button>
              </div>
            </motion.div>
          )}

          <div className="space-y-1">
            {renderFolderTree(null)}
          </div>
        </div>

        {/* Canvases Section */}
        <div className={`${isCollapsed ? 'px-2 py-3' : 'px-4 py-3'} border-t border-border-color`}>
          <div className={`flex items-center ${isCollapsed ? 'justify-center mb-2' : 'justify-between mb-2'}`}>
            {!isCollapsed && (
              <h2 className="text-xs font-mono text-foreground-muted uppercase">
                {t('canvases')}
              </h2>
            )}
            <button
              onClick={() => setIsAddingCanvas(true)}
              className="text-accent-secondary hover:text-accent-primary transition-colors"
              title={t('addCanvas')}
            >
              <Plus size={isCollapsed ? 22 : 16} />
            </button>
          </div>

          {isAddingCanvas && !isCollapsed && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-3 p-2 bg-background border-2 border-accent-primary"
            >
              <input
                type="text"
                placeholder={t('canvasNamePlaceholder')}
                value={newCanvasName}
                onChange={(e) => setNewCanvasName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCanvas();
                  if (e.key === 'Escape') {
                    setIsAddingCanvas(false);
                    setNewCanvasName('');
                  }
                }}
                autoFocus
                className="w-full bg-transparent text-sm font-mono focus:outline-none"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleAddCanvas}
                  className="flex-1 py-1 bg-accent-primary text-background text-xs font-mono hover:bg-accent-secondary transition-colors"
                >
                  {t('add')}
                </button>
                <button
                  onClick={() => {
                    setIsAddingCanvas(false);
                    setNewCanvasName('');
                  }}
                  className="flex-1 py-1 border-2 border-border-color text-xs font-mono hover:border-accent-primary transition-colors"
                >
                  {t('cancel')}
                </button>
              </div>
            </motion.div>
          )}

          <div className="space-y-1">
            {canvases.map((canvas, index) => (
              <motion.div
                key={canvas.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group"
              >
                {editingCanvasId === canvas.id && !isCollapsed ? (
                  <div className="p-2 bg-background border-2 border-accent-primary">
                    <input
                      type="text"
                      value={editingCanvasName}
                      onChange={(e) => setEditingCanvasName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameCanvas(canvas.id);
                        if (e.key === 'Escape') {
                          setEditingCanvasId(null);
                          setEditingCanvasName('');
                        }
                      }}
                      autoFocus
                      className="w-full bg-transparent text-sm font-mono focus:outline-none"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => handleRenameCanvas(canvas.id)}
                        className="flex-1 py-1 bg-accent-primary text-background text-xs font-mono hover:bg-accent-secondary transition-colors"
                      >
                        {t('save')}
                      </button>
                      <button
                        onClick={() => {
                          setEditingCanvasId(null);
                          setEditingCanvasName('');
                        }}
                        className="flex-1 py-1 border-2 border-border-color text-xs font-mono hover:border-accent-primary transition-colors"
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`
                      flex items-center ${isCollapsed ? 'justify-center px-2 py-4' : 'gap-2 rounded-md px-3 py-2'} cursor-pointer
                      transition-all duration-200
                      ${activeSelection?.type === 'canvas' && activeSelection?.id === canvas.id
                        ? 'bg-accent-primary text-background'
                        : 'hover:bg-surface-hover text-foreground-muted'
                      }
                      border-l-3 ${activeSelection?.type === 'canvas' && activeSelection?.id === canvas.id ? 'border-accent-secondary' : 'border-transparent'}
                    `}
                    onClick={() => handleCanvasClick(canvas.id)}
                    title={isCollapsed ? canvas.name : undefined}
                  >
                    <Grid3x3 size={isCollapsed ? 22 : 16} />
                    {!isCollapsed && (
                      <>
                        <span className="flex-1 text-sm font-mono truncate">
                          {canvas.name}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCanvasId(canvas.id);
                            setEditingCanvasName(canvas.name);
                          }}
                          className="opacity-0 group-hover:opacity-100 hover:text-accent-secondary transition-all"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCanvas(canvas.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 hover:text-accent-primary transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Kanban Board Section */}
        <div className={`${isCollapsed ? 'px-2 py-3' : 'px-4 py-3'} border-t border-border-color`}>
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!isCollapsed && (
              <h2 className="text-xs font-mono text-foreground-muted uppercase">
                {t('kanbanBoard')}
              </h2>
            )}
          </div>
          <div className="mt-2">
            <div
              className={`
                flex items-center ${isCollapsed ? 'justify-center px-2 py-4' : 'gap-2 rounded-md px-3 py-2'} cursor-pointer
                transition-all duration-200
                ${activeSelection?.type === 'quickAction' && activeSelection?.id === 'kanban'
                  ? 'bg-accent-primary text-background'
                  : 'hover:bg-surface-hover text-foreground-muted'
                }
                border-l-3 ${activeSelection?.type === 'quickAction' && activeSelection?.id === 'kanban' ? 'border-accent-secondary' : 'border-transparent'}
              `}
              onClick={() => {
                // Save current selection for return (no longer needed since no navigation)
                // Dispatch event to open Kanban view
                window.dispatchEvent(new CustomEvent('openKanban'));
                setActiveSelection({ type: 'quickAction', id: 'kanban' });
              }}
              title={isCollapsed ? t('kanbanBoard') : undefined}
            >
              <Kanban size={isCollapsed ? 22 : 16} />
              {!isCollapsed && (
                <span className="flex-1 text-sm font-mono truncate">
                  {t('kanbanBoard')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer - Total Notes & Settings */}
      <div className="border-t-2 border-border-color">
          {/* Total Notes - Only visible when expanded */}
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="p-4 text-xs font-mono text-foreground-muted"
              >
                <div className="flex justify-between">
                  <span>{t('totalNotes')}</span>
                  <span className="text-accent-primary">{totalNotes}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Settings Button */}
          <div className={`${!isCollapsed && 'border-t-2 border-border-color'}`}>
            <button
              onClick={() => {
                setIsSettingsOpen(true);
                setActiveSelection({ type: 'quickAction', id: 'settings' });
              }}
              className={`
                w-full flex items-center ${isCollapsed ? 'justify-center py-4' : 'gap-3 px-3 py-2'}
                transition-all duration-200
                text-sm font-mono
                ${activeSelection?.type === 'quickAction' && activeSelection?.id === 'settings'
                  ? 'bg-accent-primary text-background border-l-3 border-accent-secondary'
                  : 'text-foreground-muted hover:bg-surface-hover hover:text-foreground border-l-3 border-transparent'
                }
              `}
              title={isCollapsed ? t('settings') : undefined}
            >
              <Settings size={isCollapsed ? 24 : 18} />
              {!isCollapsed && (
                <span className="uppercase">{t('settings')}</span>
              )}
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Settings Modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}

function QuickActionButton({ 
  icon, 
  label, 
  onClick,
  isCollapsed,
  tooltip,
  isActive = false
}: { 
  icon: React.ReactNode; 
  label: string; 
  onClick: () => void;
  isCollapsed: boolean;
  tooltip: string;
  isActive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center ${isCollapsed ? 'justify-center py-4' : 'gap-2 rounded-md px-3 py-2'}
        transition-all duration-200
        text-sm font-mono
        ${isActive
          ? 'bg-accent-primary text-background border-l-3 border-accent-secondary'
          : 'text-foreground-muted hover:bg-surface-hover hover:text-foreground border-l-3 border-transparent'
        }
      `}
      title={isCollapsed ? tooltip : undefined}
    >
      {icon}
      {!isCollapsed && <span>{label}</span>}
    </button>
  );
}
