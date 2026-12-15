const KEY = 'jam-theme'

export const readTheme = () => localStorage.getItem(KEY) || 'light'

export const applyTheme = (theme) => {
  localStorage.setItem(KEY, theme)
  document.documentElement.dataset.theme = theme
}
