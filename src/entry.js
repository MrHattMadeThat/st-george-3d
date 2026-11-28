const params = new URLSearchParams(location.search);
const graniteLink = ['journey', 'clean', 'preset', 'nowelcome', 'capture'].some(key => params.has(key));
if (params.get('era') === 'granite' || (!params.has('era') && graniteLink)) {
  await import('./main.js');
} else {
  const { openAtlas } = await import('./atlas.js');
  openAtlas(params.get('era') === 'clinch');
}
