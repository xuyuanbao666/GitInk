// Only the CLI and fixture tests use the owner's historical public calendar.
import snapshot from './snapshot.js'
import { normalize } from './profile.js'

export const demoProfile = normalize(snapshot, undefined, undefined, 'snapshot')
