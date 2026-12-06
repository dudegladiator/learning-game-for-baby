export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      if (!document.exitFullscreen) return false;
      await document.exitFullscreen();
    } else {
      if (!document.documentElement.requestFullscreen) return false;
      await document.documentElement.requestFullscreen();
    }
    return true;
  } catch {
    return false;
  }
}
