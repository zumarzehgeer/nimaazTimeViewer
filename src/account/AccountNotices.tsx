import type { ReactNode } from 'react'

/** Corner stack for account prompts: above the screen buttons, on the side away from the prayer times. */
export function AccountNotices({ children }: { children: ReactNode }) {
  return (
    <div className="fixed start-4 bottom-[calc(clamp(2.5rem,4vw,4rem)+60px)] z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-3 empty:hidden">
      {children}
    </div>
  )
}
