// Single zen river theme
const theme = {
  water: {
    colors: ['rgba(65, 85, 90, 0.92)', 'rgba(45, 65, 72, 0.95)', 'rgba(30, 48, 55, 1)'],
    caustics: 'rgba(120, 140, 135, 0.05)',
    ripple: 'rgba(140, 160, 155, 0.35)'
  },
  objects: {
    // natural pebble colors - greys, beiges, soft browns
    colors: [
      [35, 30, 58],   // warm grey
      [30, 25, 52],   // cool grey
      [40, 20, 62],   // light stone
      [25, 35, 48],   // dark pebble
      [45, 25, 55],   // beige
      [20, 30, 45],   // slate
      [38, 22, 68],   // pale stone
    ]
  },
  particles: 'rgba(160, 170, 165, 0.15)',
  vignette: 'rgba(20, 30, 28, 0.4)'
}

export function getTheme() {
  return theme
}

export function randomObjectColor() {
  const colors = theme.objects.colors
  const [h, s, l] = colors[Math.floor(Math.random() * colors.length)]
  // add slight variation
  const hVar = h + (Math.random() - 0.5) * 10
  const sVar = s + (Math.random() - 0.5) * 8
  const lVar = l + (Math.random() - 0.5) * 10
  return `hsl(${hVar}, ${sVar}%, ${lVar}%)`
}
