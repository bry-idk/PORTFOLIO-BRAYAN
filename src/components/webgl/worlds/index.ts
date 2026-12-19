import { ProjectId } from '../../../types/portfolio'
import { createKaneWorld } from './kaneWorld'
import { createNotasWorld } from './notasWorld'
import { createPalenqueWorld } from './palenqueWorld'
import { createReminiscenciaWorld } from './reminiscenciaWorld'
import { createSognoWorld } from './sognoWorld'
import { createTadc2World } from './tadc2World'
import { createVestigioWorld } from './vestigioWorld'
import { ProjectWorldInstance } from './worldUtils'

export type {
  ProjectWorldInstance,
  ProjectWorldUpdateContext,
} from './worldUtils'
export { disposeObject3D } from './worldUtils'

export function createProjectWorld(
  projectId: ProjectId,
  lowPower: boolean
): ProjectWorldInstance {
  switch (projectId) {
    case 'cronicas-de-palenque':
      return createPalenqueWorld(lowPower)
    case 'kane-no-hibiki':
      return createKaneWorld(lowPower)
    case 'sogno':
      return createSognoWorld(lowPower)
    case 'notas-y-colores':
      return createNotasWorld(lowPower)
    case 'the-amazing-digital-circus-2':
      return createTadc2World(lowPower)
    case 'reminiscencia':
      return createReminiscenciaWorld(lowPower)
    case 'vestigio':
      return createVestigioWorld(lowPower)
  }
}
