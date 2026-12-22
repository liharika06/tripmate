import { CURRENCIES } from '../data/destinations'

export function formatMoneyFromInr(amountInr, currencyCode = 'INR') {
  if (amountInr === null || amountInr === undefined || Number.isNaN(Number(amountInr))) {
    return '—'
  }
  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0]
  const converted = Number(amountInr) * currency.fxFromInr
  const rounded = currency.code === 'INR' ? Math.round(converted) : Math.round(converted * 10) / 10
  return `${currency.symbol}${rounded.toLocaleString(currency.code === 'INR' ? 'en-IN' : 'en-US', {
    maximumFractionDigits: currency.code === 'INR' ? 0 : 0,
  })}`
}

export function buildMarkdownExport(plan) {
  const summary = plan.request_summary || {}
  const budget = plan.budget || {}
  const currency = summary.currency || 'INR'
  const lines = [
    `# TripMate AI — ${summary.destination || 'Travel Plan'}`,
    '',
    `- **Thread ID:** \`${plan.thread_id}\``,
    `- **Duration:** ${summary.num_days || 0} day(s)`,
    `- **Travellers:** ${summary.travelers || 1}`,
    `- **Departure:** ${summary.departure_city || 'Not specified'}`,
    `- **Dates:** ${summary.start_date || 'Flexible'} → ${summary.end_date || 'Flexible'}`,
    `- **Preferences:** ${(summary.preferences || []).join(', ') || 'General'}`,
    `- **Estimated Total:** ${formatMoneyFromInr(budget.total_estimated_inr, currency)}`,
    '',
    '## Executive Summary',
    plan.final_recommendation || '',
    '',
    '## Day-by-Day Itinerary',
  ]

  for (const day of plan.itinerary || []) {
    lines.push(
      `### Day ${day.day}: ${day.title}`,
      `- **Morning:** ${day.morning}`,
      `- **Afternoon:** ${day.afternoon}`,
      `- **Evening:** ${day.evening}`,
      day.food_highlight ? `- **Food Highlight:** ${day.food_highlight}` : '',
      day.estimated_day_cost_inr
        ? `- **Estimated Day Cost:** ${formatMoneyFromInr(day.estimated_day_cost_inr, currency)}`
        : '',
      '',
    )
  }

  if ((plan.hotels?.hotels || []).length > 0) {
    lines.push('## Researched Hotels (Verify Live Availability)')
    for (const h of plan.hotels.hotels) {
      lines.push(
        `- **${h.name}**${h.location ? ` (${h.location})` : ''}: ${h.description}${h.estimated_price_note ? ` — _${h.estimated_price_note}_` : ''}${h.source_url ? ` ([Source](${h.source_url}))` : ''}`,
      )
    }
    lines.push('')
  }

  lines.push('## Budget Breakdown')
  for (const cat of budget.categories || []) {
    lines.push(
      `- **${cat.category}:** ${formatMoneyFromInr(cat.estimated_inr, currency)} (${cat.share_percent}%) — ${cat.notes}`,
    )
  }
  lines.push('')

  if ((plan.travel_tips || []).length > 0) {
    lines.push('## Travel Tips & Safety')
    for (const tip of plan.travel_tips) {
      lines.push(`- ${tip}`)
    }
  }

  return lines.filter((l) => l !== null && l !== undefined).join('\n')
}

export function downloadTextFile(filename, content, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
