// The sidebar icon, which-breaker:hat. Home Assistant looks up other icon sets in window.customIcons.
// The drawing is art/sidebar.svg. The hole runs the opposite way around from the hat, or it would fill in.
const hat = {
  viewBox: '0 0 24 24',
  path: 'M4 17L8 6.4C9.2 3.5 11.5 2 14.3 2C17.4 2 19.6 3.7 20.4 6.7C18.8 5.4 17.3 5.6 16.8 7L20 17ZM8 10V15H16V10ZM9 11H12V14H9ZM3.5 18H20.5A2 2 0 0 1 20.5 22H3.5A2 2 0 0 1 3.5 18Z',
};
window.customIcons = window.customIcons || {};
window.customIcons['which-breaker'] = {
  getIcon: async () => hat,
  getIconList: async () => [{ name: 'hat', keywords: ['breaker', 'panel', 'witch'] }],
};
