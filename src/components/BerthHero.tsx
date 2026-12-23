import { Stamp, ChartScale } from '@/components/ChartDecor'
import { BlurFade } from '@/components/magicui/blur-fade'

interface BerthHeroProps {
  code: string
  label: string
  title: string
  subtitle?: string
}

export function BerthHero({ code, label, title, subtitle }: BerthHeroProps) {
  return (
    <header className="relative overflow-hidden border-t-4 border-amber-500 bg-wharf-950">
      <div className="chart-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="wharf-wide relative flex items-end justify-between gap-8 py-14 sm:py-20">
        <BlurFade blur="0px" offset={10} duration={0.4} className="max-w-2xl">
          <div className="sign-kicker">CHART NO. {code} / {label}</div>
          <h1 className="sign-title mt-4 text-5xl leading-[1.08] sm:text-7xl">{title}</h1>
          {subtitle && <p className="mt-6 text-base leading-relaxed text-salt-300">{subtitle}</p>}
          <div className="mt-8 max-w-md">
            <ChartScale label={`BERTH ${code}`} />
          </div>
        </BlurFade>
        <div className="hidden shrink-0 items-center gap-6 sm:flex">
          <Stamp lines={['FUZZSTAR', `NO. ${code}`, 'HARBOR']} />
          <span
            aria-hidden="true"
            className="select-none font-num text-[10rem] font-bold leading-none text-wharf-700"
          >
            {code}
          </span>
        </div>
      </div>
    </header>
  )
}
