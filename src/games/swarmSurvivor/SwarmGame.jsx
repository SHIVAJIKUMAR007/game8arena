import LevelGameShell from '../../platform/LevelGameShell'
import SwarmBoard from './SwarmBoard'
import { config } from './config'

export default function SwarmGame(props) {
  return <LevelGameShell gameId="swarm" title="Swarm Survivor" config={config} Board={SwarmBoard} {...props} />
}
