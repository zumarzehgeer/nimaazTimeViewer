import { IconBuildingMosque } from '@tabler/icons-react'

/** The app's mark on pages without the display: a mosque on the lattice. */
export function AppMark({ pulse = false }: { pulse?: boolean }) {
  return (
    <span aria-hidden="true" className={`relative mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-primary text-primary-ink ${pulse ? 'animate-pulse' : ''}`}>
      <span className="lattice-on-teal absolute inset-0" />
      <IconBuildingMosque size={34} strokeWidth={1.5} className="relative" />
    </span>
  )
}
