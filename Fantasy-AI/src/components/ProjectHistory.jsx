import React, { useState, useRef, useEffect } from 'react'
import {
  FolderOpen,
  Clock,
  MoreHorizontal,
  Eye,
  Pencil,
  Copy,
  Trash2,
} from 'lucide-react'

export default function ProjectHistory({ projects = [], onSelectProject }) {
  const [openMenuId, setOpenMenuId] = useState(null)
  const menuRef = useRef(null)

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuId(null)
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openMenuId])

  const toggleMenu = (e, id) => {
    e.stopPropagation()
    setOpenMenuId(openMenuId === id ? null : id)
  }

  const menuActions = [
    { label: 'View', icon: Eye },
    { label: 'Rename', icon: Pencil },
    { label: 'Duplicate', icon: Copy },
  ]

  return (
    <div className="p-5 rounded-2xl space-y-4 glass-card-inner">
      <div className="flex items-center justify-between">
        <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.1em] flex items-center gap-1.5">
          <FolderOpen className="w-3.5 h-3.5 text-purple-400" />
          Recent Projects
        </h4>
        <button className="text-[11px] text-purple-400 hover:text-purple-300 font-medium transition-colors">
          View All
        </button>
      </div>

      <div className="space-y-1.5">
        {projects.length === 0 ? (
          <p className="text-[11px] text-slate-600 italic py-4 text-center">
            No projects yet. Create your first one above.
          </p>
        ) : (
          projects.map((proj) => (
            <div
              key={proj.id}
              onClick={() => onSelectProject?.(proj)}
              className="group relative p-3 rounded-xl cursor-pointer transition-all duration-200 flex items-start justify-between hover:bg-purple-500/[0.04] border border-transparent"
              style={{ '--hover-border': 'rgba(139, 92, 246, 0.06)' }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.06)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[13px] font-medium text-slate-200 truncate group-hover:text-white transition-colors">
                  {proj.title}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-[10px] font-medium px-2 py-0.5 rounded-full text-slate-400"
                    style={{
                      background: 'rgba(139, 92, 246, 0.06)',
                      border: '1px solid rgba(139, 92, 246, 0.08)',
                    }}
                  >
                    {proj.type}
                  </span>
                  <div className="flex items-center gap-1 text-slate-500">
                    <Clock className="w-2.5 h-2.5" />
                    <span className="text-[10px]">{proj.date}</span>
                  </div>
                </div>
              </div>

              {/* Actions menu */}
              <div className="relative shrink-0 ml-2" ref={openMenuId === proj.id ? menuRef : null}>
                <button
                  onClick={(e) => toggleMenu(e, proj.id)}
                  className="p-1.5 text-slate-600 hover:text-slate-300 rounded-lg hover:bg-purple-500/[0.06] transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                  aria-label="Project actions"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {openMenuId === proj.id && (
                  <div
                    className="absolute right-0 mt-1 w-36 rounded-xl shadow-2xl shadow-black/60 z-30 py-1 overflow-hidden"
                    style={{
                      background: 'rgba(15, 10, 35, 0.95)',
                      border: '1px solid rgba(139, 92, 246, 0.1)',
                      backdropFilter: 'blur(20px)',
                    }}
                  >
                    {menuActions.map((action) => (
                      <button
                        key={action.label}
                        onClick={(e) => {
                          e.stopPropagation()
                          setOpenMenuId(null)
                        }}
                        className="w-full text-left px-3 py-2 text-[12px] text-slate-300 hover:bg-purple-500/[0.06] hover:text-white flex items-center gap-2 transition-colors"
                      >
                        <action.icon className="w-3.5 h-3.5 text-slate-500" />
                        {action.label}
                      </button>
                    ))}
                    <div className="h-px my-1" style={{ background: 'rgba(139, 92, 246, 0.06)' }} />
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setOpenMenuId(null)
                      }}
                      className="w-full text-left px-3 py-2 text-[12px] text-rose-400 hover:bg-rose-500/[0.06] hover:text-rose-300 flex items-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
