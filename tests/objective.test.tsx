import { type ContextType, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { claim, fresh } from '../src/engine'
import { NotificationBell, Notifications, Objective } from '../src/Objective'
import { UI } from '../src/ui'

it('keeps the passenger grant visible alongside the next goal until collected', () => {
  const s = { ...fresh(), flights: 20, goal: 2, pax: 50, notificationRead: 'reward:2' }
  const context = { s, v: { page: 'notifications' } } as ContextType<typeof UI>
  const render = (child: ReactNode) =>
    renderToStaticMarkup(<UI.Provider value={context}>{child}</UI.Provider>)

  for (const view of [<Objective />, <Objective compact />, <Notifications />]) {
    const html = render(view)
    expect(html).toContain('Claim $20,000')
    expect(html).toContain('Connect 5 airports')
  }
  expect(render(<NotificationBell />)).toContain('Reward ready to claim')
  expect(claim(s)).toBe(true)
  expect(render(<NotificationBell />)).not.toContain('Reward ready to claim')
  expect(render(<Objective />)).not.toContain('Claim $20,000')
  expect(render(<Objective />)).toContain('Connect 5 airports')
})
