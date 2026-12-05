import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  FolderOpen,
  Search,
  Plus,
  Trash2,
  Copy,
  Calendar,
  Pencil,
  Check,
  X,
} from 'lucide-react'
import { useToast } from '../../../context/ToastContext'
import {
  deleteProjectRequest,
  duplicateProjectRequest,
  updateProjectRequest,
} from '../../../services/apiClient'

export default function ProjectsView({
  projects = [],
  onSelectProject,
  onNewProject,
  onProjectsChange,
}) {
  const toast = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState('All')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')

  const filteredProjects = projects.filter((p) => {
    const typeText = (p.type || p.project_type || 'Campaign').toLowerCase()
    const matchesTag = selectedTag === 'All' || typeText.includes(selectedTag.toLowerCase())
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      (p.title || '').toLowerCase().includes(q) || typeText.includes(q)
    return matchesTag && matchesSearch
  })

  const formatProject = (p) => ({
    ...p,
    type: p.project_type || p.type || 'Campaign',
    date: p.updated_at || p.created_at ? new Date(p.updated_at || p.created_at).toLocaleDateString() : 'Saved',
  })

  const handleDuplicate = async (project, e) => {
    e.stopPropagation()
    try {
      const res = await duplicateProjectRequest(project.id)
      if (res?.success && res.project) {
        onProjectsChange?.([formatProject(res.project), ...projects])
        toast.success(`Duplicated "${project.title}"!`)
      }
    } catch {
      // Error toast handled by apiClient
    }
  }

  const handleDelete = async (project, e) => {
    e.stopPropagation()
    try {
      await deleteProjectRequest(project.id)
      onProjectsChange?.(projects.filter((p) => p.id !== project.id))
      toast.info(`Deleted "${project.title}".`)
    } catch {
      // Error toast handled by apiClient
    }
  }

  const handleStartRename = (project, e) => {
    e.stopPropagation()
    setEditingId(project.id)
    setEditingTitle(project.title)
  }

  const handleSaveRename = async (project, e) => {
    e?.stopPropagation()
    const clean = editingTitle.trim()
    if (!clean) {
      toast.error('Project title cannot be empty.')
      return
    }
    try {
      const res = await updateProjectRequest(project.id, { title: clean })
      if (res?.success && res.project) {
        onProjectsChange?.(
          projects.map((p) => (p.id === project.id ? formatProject(res.project) : p))
        )
        setEditingId(null)
        toast.success('Project renamed.')
      }
    } catch {
      // Handled by apiClient
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 mb-2">
            <FolderOpen className="w-3.5 h-3.5 text-[#d946ef]" />
            Campaign Workspaces
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Saved Projects
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Organize multi-modal campaigns, rename or duplicate saved runs, and reopen drafts anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-600/30 cursor-pointer self-start sm:self-auto transition-transform active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {['All', 'Campaign', 'Blog', 'Social'].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedTag === tag
                  ? 'text-white bg-purple-600/30 border border-purple-500/40'
                  : 'text-slate-400 hover:text-white bg-white/[0.03] border border-white/[0.08]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
          />
        </div>
      </div>

      {/* Project Cards Grid */}
      {filteredProjects.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white/[0.02] border border-white/[0.06] p-8">
          <FolderOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No saved projects yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Generate a campaign from the Home composer to persist your structured blog, social copy, and prompts here.
          </p>
          <button
            type="button"
            onClick={onNewProject}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 cursor-pointer"
          >
            Start New Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              onClick={() => editingId !== project.id && onSelectProject?.(project)}
              className="group rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:translate-y-[-2px] cursor-pointer"
              style={{
                background: 'rgba(14, 9, 34, 0.72)',
                border: '1px solid rgba(168, 85, 247, 0.16)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/15 flex items-center justify-center text-purple-300 group-hover:bg-purple-500/25 transition-colors">
                    <FolderOpen className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                    {project.type || project.project_type || 'Campaign'}
                  </span>
                </div>

                {editingId === project.id ? (
                  <div className="flex items-center gap-1.5 mb-2" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded-lg bg-black/50 border border-purple-500/50 text-xs text-white focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={(e) => handleSaveRename(project, e)}
                      className="p-1 text-emerald-400 hover:text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingId(null)
                      }}
                      className="p-1 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <h3 className="text-sm font-semibold text-white group-hover:text-purple-300 transition-colors line-clamp-2 mb-2">
                    {project.title}
                  </h3>
                )}

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {project.data?.blog?.slice(0, 110) ||
                    project.description ||
                    'Multi-asset campaign with structured marketing outputs.'}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <Calendar className="w-3 h-3" />
                  {project.date || 'Saved'}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleStartRename(project, e)}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                    title="Rename project"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDuplicate(project, e)}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                    title="Duplicate project"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(project, e)}
                    className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-white/[0.06] transition-colors"
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
