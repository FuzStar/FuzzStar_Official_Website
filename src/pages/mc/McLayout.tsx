import { Outlet } from 'react-router'
import { McNav } from '@/components/mc/McNav'

export function McLayout() {
  return (
    <>
      <McNav />
      <div className="relative bg-wharf-900">
        <Outlet />
      </div>
    </>
  )
}
