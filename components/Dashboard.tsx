'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Plus, Link as LinkIcon, Video } from 'lucide-react';
import { VideoNote } from '@/types';
import VideoCard from './VideoCard';

interface DashboardProps {
  notes: VideoNote[];
  onAddNote: (url: string) => Promise<boolean>;
  onNoteClick: (noteId: string) => void;
  onStatusChange: (noteId: string, status: VideoNote['status']) => void;
  onDeleteNote?: (noteId: string) => void;
}

export default function Dashboard({ notes, onAddNote, onNoteClick, onStatusChange, onDeleteNote }: DashboardProps) {
  const { t } = useTranslation('common');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNoteUrl, setNewNoteUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAddNote = async () => {
    if (newNoteUrl.trim()) {
      setIsLoading(true);
      try {
        const added = await onAddNote(newNoteUrl.trim());
        if (added) {
          setNewNoteUrl('');
          setIsAddingNote(false);
        }
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="flex-1 h-screen overflow-y-auto bg-background grid-noise">
      <div className="mx-auto max-w-400 px-6 py-5 sm:px-8 lg:px-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col gap-4 border-b border-border-color pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-display mb-2 text-3xl text-foreground tracking-wide sm:text-4xl">
                {t('videoLibrary')}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-foreground-muted">
                <span className="border border-border-color bg-surface px-2 py-1">
                  {notes.length} {notes.length !== 1 ? t('videos') : t('video')}
                </span>
                <span className="border border-border-color bg-surface px-2 py-1">
                  {notes.filter(n => n.status === 'watched').length} {t('watched')}
                </span>
                <span className="border border-border-color bg-surface px-2 py-1">
                  {notes.filter(n => n.status === 'important').length} {t('important')}
                </span>
              </div>
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsAddingNote(true)}
              className="
                px-4 py-2.5 shrink-0 self-start whitespace-nowrap
                bg-accent-primary 
                text-background
                theme-border
                text-display text-sm
                hover:brightness-110
                transition-all duration-200
                flex items-center gap-2
              "
              style={{
                borderColor: 'var(--border)',
                borderStyle: 'solid',
                boxShadow: 'var(--shadow-brutal)'
              }}
            >
              <Plus size={24} />
              {t('addVideo')}
            </motion.button>
          </div>

          {/* Add Note Input */}
          {isAddingNote && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-5 border-2 border-accent-primary bg-surface p-4 shadow-[4px_4px_0px_var(--accent-primary)] sm:p-5"
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <LinkIcon className="hidden shrink-0 text-accent-primary sm:block" size={20} />
                <input
                  type="text"
                  placeholder={t('pasteYouTubeUrl')}
                  value={newNoteUrl}
                  onChange={(e) => setNewNoteUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddNote();
                    if (e.key === 'Escape') {
                      setIsAddingNote(false);
                      setNewNoteUrl('');
                    }
                  }}
                  autoFocus
                  disabled={isLoading}
                  className="
                    flex-1 px-4 py-3
                    bg-background
                    border-2 border-border-color
                    text-mono text-sm
                    focus:border-accent-secondary focus:outline-none
                    disabled:opacity-50
                    transition-colors
                  "
                />
                <button
                  onClick={handleAddNote}
                  disabled={isLoading}
                  className="
                    px-6 py-3
                    bg-accent-secondary
                    text-background
                    text-display text-lg
                    hover:bg-accent-primary
                    disabled:opacity-50
                    transition-colors
                  "
                >
                  {isLoading ? t('loading') : t('add')}
                </button>
                <button
                  onClick={() => {
                    setIsAddingNote(false);
                    setNewNoteUrl('');
                  }}
                  disabled={isLoading}
                  className="
                    px-6 py-3
                    border-2 border-border-color
                    text-display text-lg
                    hover:border-accent-primary hover:text-accent-primary
                    disabled:opacity-50
                    transition-colors
                  "
                >
                  {t('cancel')}
                </button>
              </div>
              <p className="mt-3 text-xs font-mono text-foreground-muted">
                {t('supportedUrls')}
              </p>
            </motion.div>
          )}
        </motion.div>

        {/* Video Grid */}
        {notes.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-auto flex min-h-[420px] max-w-5xl flex-col items-center justify-center border border-border-color bg-surface/40 px-6 py-16 text-center"
          >
            <Video
              aria-hidden="true"
              size={56}
              strokeWidth={1.5}
              className="mb-5 text-accent-primary"
            />
            <h2 className="text-display mb-2 text-2xl sm:text-3xl">{t('noVideosYet')}</h2>
            <p className="text-mono mb-6 max-w-md text-sm leading-relaxed text-foreground-muted">
              {t('startBuildingKnowledgeBase')}
            </p>
            <button
              onClick={() => setIsAddingNote(true)}
              className="
                px-5 py-3
                bg-accent-primary
                text-background
                border-2 border-accent-primary
                text-display text-base
                shadow-[3px_3px_0px_var(--accent-secondary)]
                hover:shadow-[4px_4px_0px_var(--accent-secondary)]
                hover:-translate-x-px hover:-translate-y-px
                transition-all duration-200
              "
            >
              {t('addYourFirstVideo')}
            </button>
          </motion.div>
        ) : (
          <div className="theme-aware-grid">
            {notes.map((note, index) => (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <VideoCard
                  note={note}
                  onClick={() => onNoteClick(note.id)}
                  onStatusChange={onStatusChange}
                  onDelete={onDeleteNote}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
