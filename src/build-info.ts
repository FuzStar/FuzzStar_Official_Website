declare const __BUILD_VERSION__: string
declare const __BUILD_ID__: string
declare const __REQUIREMENT_ID__: string

export const BUILD_INFO = Object.freeze({
  version: __BUILD_VERSION__,
  buildId: __BUILD_ID__,
  requirementId: __REQUIREMENT_ID__,
})
