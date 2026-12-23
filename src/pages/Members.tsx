import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { BerthHero } from '@/components/BerthHero'
import { members, type Member } from '@/content'

function MemberCard({ member }: { member: Member }) {
  return (
    <article className="ticket group relative flex h-full flex-col p-5 transition-colors hover:border-amber-500/60">
      <div className="flex items-start gap-4">
        {member.avatar && (
          <img
            src={member.avatar}
            alt={member.name}
            loading="lazy"
            className="size-14 shrink-0 rounded-md border border-wharf-500 object-cover"
          />
        )}
        <div className="min-w-0">
          <h3 className="sign-title text-xl transition-colors group-hover:text-amber-300">
            <Link to={`/members/${member.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {member.name}
            </Link>
          </h3>
          <p className="sign-kicker mt-1 text-xs">{member.role}</p>
        </div>
      </div>
      {(member.motto || member.bio) && (
        <blockquote className="mt-4 line-clamp-3 border-l-2 border-amber-500/50 pl-3 text-sm leading-relaxed text-salt-300">
          <span className="text-salt-500">「</span>{member.motto || member.bio}<span className="text-salt-500">」</span>
        </blockquote>
      )}
      {member.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {member.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="border border-wharf-600 px-1.5 py-0.5 text-[11px] text-salt-500">
              {tag}
            </span>
          ))}
        </div>
      )}
      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between border-t border-wharf-600 pt-3 text-xs text-salt-500 transition-colors group-hover:text-amber-300">
          <span>船员档案</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </article>
  )
}

export function Members() {
  return (
    <div className="wharf-wide pb-20">
      <BerthHero
        code="02"
        label="成员"
        title="工作人员"
        subtitle="社区靠这些人出力维持。点一张成员卡，看他的船员档案。"
      />
      {members.length > 0 ? (
        <div className="grid gap-5 py-12 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <MemberCard key={member.slug} member={member} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-salt-500">
          名单还没公开。 <Link to="/join" className="text-amber-300 hover:underline">加入我们</Link>
        </div>
      )}
    </div>
  )
}
