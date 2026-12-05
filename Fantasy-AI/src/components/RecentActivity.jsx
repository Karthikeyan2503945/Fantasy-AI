import React from 'react'
import {
  Activity,
  BookOpen,
  Image as ImageIcon,
  Video,
  TrendingUp,
  MessageSquare,
  Layers,
} from 'lucide-react'

const ICON_MAP = {
  blog: BookOpen,
  image: ImageIcon,
  video: Video,
  seo: TrendingUp,
  chat: MessageSquare,
  social: Layers,
}

const COLOR_MAP = {
  blog: 'text-indigo-400 bg-indigo-500/10',
  image: 'text-fuchsia-400 bg-fuchsia-500/10',
  video: 'text-pink-400 bg-pink-500/10',
  seo: 'text-emerald-400 bg-emerald-500/10',
  chat: 'text-purple-400 bg-purple-500/10',
  social: 'text-blue-400 bg-blue-500/10',
}

const RECENT_ACTIVITY = [
  { type: 'blog', label: 'Blog generated', detail: 'Sustainable smart home energy', time: '3 hours ago' },
  { type: 'social', label: 'Social pack created', detail: 'Decentralized social media', time: '4 days ago' },
  { type: 'image', label: 'Image generated', detail: 'Futuristic developer workspace', time: '1 day ago' },
  { type: 'seo', label: 'SEO optimization completed', detail: 'Marketing campaign analysis', time: '5 days ago' },
  { type: 'chat', label: 'AI chat session', detail: 'Product launch strategy', time: '1 week ago' },
]

export default function RecentActivity() {
  return (
    <div className="p-5 rounded-2xl space-y-4 glass-card-inner">
      <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.1em] flex items-center gap-1.5">
        <Activity className="w-3.5 h-3.5 text-emerald-400" />
        Recent Activity
      </h4>

      <div className="space-y-1">
        {RECENT_ACTIVITY.map((item, i) => {
          const Icon = ICON_MAP[item.type] || Activity
          const colors = COLOR_MAP[item.type] || 'text-slate-400 bg-slate-500/10'

          return (
            <div
              key={i}
              className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-purple-500/[0.04] transition-colors group cursor-default"
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${colors}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-slate-300 group-hover:text-white transition-colors truncate">
                  {item.label}
                </p>
                <p className="text-[10px] text-slate-600 truncate">
                  {item.detail}
                </p>
              </div>
              <span className="text-[10px] text-slate-600 shrink-0 whitespace-nowrap">
                {item.time}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
