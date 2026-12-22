/** Dispose owned Three.js resources when a memoized object is replaced or unmounted. */
export function disposeGeometry(geometry) {
  geometry?.dispose()
}
