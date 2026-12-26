// Loads the 3D scene. Returns null if this device cannot run it, and the site still works without it.
export async function loadHall() {
  if (!window.THREE) return null;
  try {
    const { hall } = await import('./engine.js');
    return hall;
  } catch (error) {
    console.warn('The 3D hall could not start.', error);
    return null;
  }
}
